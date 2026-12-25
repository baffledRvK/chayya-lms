using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Map = System.Collections.Generic.Dictionary<string, object>;
using Timer = System.Windows.Forms.Timer;

[assembly: System.Reflection.AssemblyTitle("DayFlow")]
[assembly: System.Reflection.AssemblyDescription("Your Personal Life Manager")]
[assembly: System.Reflection.AssemblyCompany("DayFlow")]
[assembly: System.Reflection.AssemblyFileVersion("1.1.0.0")]
[assembly: System.Reflection.AssemblyVersion("1.1.0.0")]

static class Program
{
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    static extern IntPtr FindWindow(string className, string name);
    [DllImport("user32.dll")]
    static extern bool PostMessage(IntPtr window, int message, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    static extern int RegisterWindowMessage(string text);
    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    static extern int SetCurrentProcessExplicitAppUserModelID(string appId);
    public static readonly int ActivateMessage = RegisterWindowMessage("DayFlow.Activate.MainWindow");

    [STAThread]
    static int Main(string[] args)
    {
        var testing = args.Length == 3 && args[0] == "--smoke";
        var preview = args.Length == 2 && args[0] == "--preview";
        var root = testing || preview ? Path.GetFullPath(args[1]) :
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "DayFlow", "Workspace");
        using (var mutex = new Mutex(false, testing || preview ?
            "Local\\DayFlow.Workspace." + root.ToUpperInvariant().GetHashCode() : "Local\\DayFlow.PersonalWorkspace"))
        {
            try { if (!mutex.WaitOne(0)) { Activate(); return 0; } }
            catch (AbandonedMutexException) { }
            try
            {
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                SetCurrentProcessExplicitAppUserModelID("DayFlow.PersonalWorkspace");
                using (var window = new DayFlowWindow(root, testing ? Path.GetFullPath(args[2]) : null))
                {
                    Application.Run(window);
                    return window.Result;
                }
            }
            catch (Exception error)
            {
                if (testing) { Directory.CreateDirectory(root); File.WriteAllText(Path.Combine(root, "smoke-error.txt"), error.ToString()); }
                else MessageBox.Show(error.Message, "DayFlow could not open", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
            finally { mutex.ReleaseMutex(); }
        }
    }

    static void Activate()
    {
        var window = FindWindow(null, DayFlowWindow.Caption);
        if (window == IntPtr.Zero) return;
        PostMessage(window, ActivateMessage, IntPtr.Zero, IntPtr.Zero);
    }
}

sealed class DayFlowWindow : Form
{
    public const string Caption = "DayFlow — Your Personal Life Manager";
    const string Origin = "https://dayflow.local/";
    const string Page = Origin + "index.html";
    const string DateFormat = "yyyy-MM-dd";
    readonly string root;
    readonly string testScript;
    readonly string database;
    readonly string ledger;
    readonly string files;
    readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = Int32.MaxValue, RecursionLimit = 128 };
    readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(17, 19, 18) };
    readonly Timer timer = new Timer { Interval = 5000 };
    readonly NotifyIcon tray = new NotifyIcon();
    readonly Dictionary<string, DateTime> sent = new Dictionary<string, DateTime>();
    readonly Dictionary<string, string> recalled = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
    readonly HashSet<string> safeAttachments = new HashSet<string>(StringComparer.OrdinalIgnoreCase) {
        ".pdf", ".txt", ".md", ".csv", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".tif", ".tiff",
        ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".odt", ".ods", ".odp", ".rtf", ".mp3", ".wav", ".m4a", ".mp4", ".webm"
    };
    Map state;
    bool quitting;
    bool full;
    Rectangle previousBounds;
    FormWindowState previousState;

    [DllImport("dwmapi.dll")]
    static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);

    public int Result { get; private set; }

    public DayFlowWindow(string workspace, string script)
    {
        root = workspace;
        testScript = script;
        database = Path.Combine(root, "dayflow.json");
        ledger = Path.Combine(root, "delivered.json");
        files = Path.Combine(root, "Attachments");
        Directory.CreateDirectory(root);
        state = ReadDocument(database);
        var delivered = ReadDocument(ledger);
        if (delivered != null)
            foreach (var item in delivered)
            {
                DateTime when;
                if (ReadTime(Convert.ToString(item.Value, CultureInfo.InvariantCulture), out when)) sent[item.Key] = when;
            }

        Text = Caption;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(17, 19, 18);
        Size = new Size(1290, 880);
        MinimumSize = new Size(700, 530);
        StartPosition = FormStartPosition.CenterScreen;
        Controls.Add(web);
        tray.Icon = Icon;
        tray.Text = "DayFlow";
        var menu = new ContextMenuStrip();
        menu.Items.Add("Open DayFlow", null, delegate { ShowWorkspace(); });
        menu.Items.Add("Reminders", null, delegate { ShowReminders(); });
        menu.Items.Add("Quit DayFlow", null, delegate { quitting = true; Close(); });
        tray.ContextMenuStrip = menu;
        tray.DoubleClick += delegate { ShowWorkspace(); };
        tray.BalloonTipClicked += delegate { ShowReminders(); };
        tray.Visible = true;
        timer.Tick += delegate { DispatchReminders(); };
        FormClosing += ClosingWindow;
        Shown += async delegate { await Start(); };
    }

    async Task Start()
    {
        ApplyTitleBar();
        try
        {
            var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(root, "WebView"));
            await web.EnsureCoreWebView2Async(environment);
            var core = web.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            core.SetVirtualHostNameToFolderMapping("dayflow.local", Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "ui"), CoreWebView2HostResourceAccessKind.Deny);
            core.NavigationStarting += (sender, e) => { if (!String.Equals(e.Uri, Page, StringComparison.Ordinal)) e.Cancel = true; };
            core.NewWindowRequested += (sender, e) => { e.Handled = true; };
            core.PermissionRequested += (sender, e) => { e.State = CoreWebView2PermissionState.Deny; };
            core.WebMessageReceived += Receive;
            if (testScript != null)
            {
                core.NavigationCompleted += async (sender, e) => {
                    if (e.IsSuccess) await RunSmoke();
                    else FinishSmoke(1, new Map { { "error", e.WebErrorStatus.ToString() } });
                };
            }
            core.Navigate(Page);
            timer.Start();
        }
        catch (Exception error)
        {
            if (testScript != null) FinishSmoke(1, new Map { { "error", error.ToString() } });
            else
            {
                MessageBox.Show(this, "DayFlow could not start the Microsoft Edge WebView2 Runtime. " + error.Message,
                    "DayFlow", MessageBoxButtons.OK, MessageBoxIcon.Error);
                quitting = true;
                Close();
            }
        }
    }

    Map ReadDocument(string path)
    {
        foreach (var entry in new[] { path, path + ".bak" })
        {
            if (!File.Exists(entry)) continue;
            try
            {
                var data = json.DeserializeObject(File.ReadAllText(entry)) as Map;
                if (data != null) return data;
            }
            catch (ArgumentException) { }
        }
        if (File.Exists(path)) throw new IOException("DayFlow could not read " + Path.GetFileName(path) + ". The file was preserved.");
        return null;
    }

    void WriteDocument(string path, object data)
    {
        var temporary = path + ".tmp";
        using (var stream = new FileStream(temporary, FileMode.Create, FileAccess.Write, FileShare.None))
        using (var writer = new StreamWriter(stream, new System.Text.UTF8Encoding(false)))
        {
            writer.Write(json.Serialize(data));
            writer.Flush();
            stream.Flush(true);
        }
        if (File.Exists(path)) File.Replace(temporary, path, path + ".bak");
        else File.Move(temporary, path);
    }

    static object Get(Map map, string key)
    {
        object value;
        return map != null && map.TryGetValue(key, out value) ? value : null;
    }
    static string Str(Map map, string key)
    {
        return Get(map, key) as string ?? "";
    }
    static bool Flag(Map map, string key, bool defaultValue = false)
    {
        var value = Get(map, key);
        return value is bool ? (bool)value : defaultValue;
    }
    static IEnumerable<Map> Rows(Map map, string key)
    {
        return ((Get(map, key) as IEnumerable) ?? new object[0]).OfType<Map>();
    }

    void Send(Map value)
    {
        if (web.CoreWebView2 != null && !IsDisposed) web.CoreWebView2.PostWebMessageAsJson(json.Serialize(value));
    }

    async void Receive(object sender, CoreWebView2WebMessageReceivedEventArgs args)
    {
        if (args.Source != Page) return;
        object id = null;
        try
        {
            var message = json.DeserializeObject(args.WebMessageAsJson) as Map;
            id = Get(message, "id");
            if (!(id is int) || (int)id < 1) return;
            object result = null;
            switch (Str(message, "action"))
            {
                case "load":
                    result = state;
                    break;
                case "save":
                    var next = Get(message, "state") as Map;
                    if (next == null || !Equals(Get(next, "version"), 1)) throw new InvalidOperationException("The workspace format was not recognized.");
                    WriteDocument(database, next);
                    state = next;
                    ApplyTitleBar();
                    break;
                case "pick":
                    // Leave the WebView2 callback before entering the file dialog's modal loop.
                    await Task.Yield();
                    result = await PickFiles();
                    break;
                case "openAttachment":
                    OpenAttachment(Str(message, "file"));
                    break;
                case "openLink":
                    OpenLink(Str(message, "url"));
                    break;
                case "fullscreen":
                    result = ToggleFullscreen();
                    break;
                case "testReminder":
                    Notify("DayFlow reminders are ready", "Test alert from your workspace.");
                    break;
                default:
                    return;
            }
            Send(new Map { { "id", id }, { "result", result } });
        }
        catch (Exception error)
        {
            if (id != null) Send(new Map { { "id", id }, { "error", error.Message } });
        }
    }

    async Task<object> PickFiles()
    {
        string[] selected;
        using (var dialog = new OpenFileDialog { Multiselect = true, CheckFileExists = true, Title = "Choose DayFlow attachments" })
        {
            if (dialog.ShowDialog(this) != DialogResult.OK) return new object[0];
            selected = dialog.FileNames;
        }
        return await Task.Run(() => CopyAttachments(selected));
    }

    List<Map> CopyAttachments(string[] selected)
    {
        Directory.CreateDirectory(files);
        var items = new List<Map>();
        var created = new List<string>();
        try
        {
            foreach (var source in selected)
            {
                var id = Guid.NewGuid().ToString("N");
                var folder = Path.Combine(files, id);
                var name = Path.GetFileName(source);
                Directory.CreateDirectory(folder);
                created.Add(folder);
                File.Copy(source, Path.Combine(folder, name));
                items.Add(new Map { { "id", id }, { "name", name } });
            }
        }
        catch
        {
            foreach (var folder in created)
                try { Directory.Delete(folder, true); } catch (IOException) { } catch (UnauthorizedAccessException) { }
            throw;
        }
        return items;
    }

    void OpenAttachment(string id)
    {
        Guid guid;
        if (!Guid.TryParseExact(id, "N", out guid)) throw new InvalidOperationException("This attachment could not be identified.");
        var folder = Path.Combine(files, guid.ToString("N"));
        if (!Directory.Exists(folder)) throw new FileNotFoundException("This attachment could not be found.");
        string file;
        if (!recalled.TryGetValue(id, out file) || !File.Exists(file))
        {
            file = Directory.EnumerateFiles(folder).FirstOrDefault();
            if (file == null) throw new FileNotFoundException("This attachment could not be found.");
            recalled[id] = file;
        }
        if (safeAttachments.Contains(Path.GetExtension(file))) Process.Start(new ProcessStartInfo(file) { UseShellExecute = true });
        else Process.Start(new ProcessStartInfo("explorer.exe", "/select,\"" + file + "\"") { UseShellExecute = true });
    }

    static void OpenLink(string address)
    {
        Uri uri;
        if (!Uri.TryCreate(address, UriKind.Absolute, out uri) || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps) || uri.Host.Length == 0)
            throw new InvalidOperationException("Use a valid http or https link.");
        Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
    }

    bool ToggleFullscreen()
    {
        if (!full)
        {
            previousState = WindowState;
            previousBounds = RestoreBounds;
            var screen = Screen.FromControl(this);
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = screen.Bounds;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            if (!previousBounds.IsEmpty) Bounds = previousBounds;
            WindowState = previousState;
        }
        full = !full;
        ApplyTitleBar();
        return full;
    }

    void ApplyTitleBar()
    {
        var dark = Str(Get(state, "settings") as Map, "theme") == "light" ? 0 : 1;
        if (DwmSetWindowAttribute(Handle, 20, ref dark, 4) != 0) DwmSetWindowAttribute(Handle, 19, ref dark, 4);
    }

    void ClosingWindow(object sender, FormClosingEventArgs args)
    {
        if (!quitting && args.CloseReason == CloseReason.UserClosing && Flag(Get(state, "settings") as Map, "tray", true))
        {
            args.Cancel = true;
            Hide();
            return;
        }
        timer.Stop();
        tray.Visible = false;
        tray.Dispose();
    }

    void ShowWorkspace()
    {
        Show();
        if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
        Activate();
        web.Focus();
    }

    protected override void WndProc(ref Message message)
    {
        if (message.Msg == Program.ActivateMessage && Program.ActivateMessage != 0) ShowWorkspace();
        base.WndProc(ref message);
    }

    void ShowReminders()
    {
        ShowWorkspace();
        Send(new Map { { "event", "openReminders" } });
    }

    static bool ReadTime(string input, out DateTime value)
    {
        return DateTime.TryParseExact(input, "yyyy-MM-dd'T'HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out value);
    }

    IEnumerable<Tuple<string, string, string, string>> Alerts(DateTime now)
    {
        foreach (var item in Rows(state, "reminders").Where(item => !Flag(item, "sample")))
            yield return Tuple.Create(Str(item, "id"), Str(item, "at"), Str(item, "title"), Str(item, "description"));

        foreach (var collection in new[] { "tasks", "school" })
            foreach (var item in Rows(state, collection).Where(item => !Flag(item, "done") && !Flag(item, "sample")))
                foreach (var alert in Rows(item, "reminders"))
                    yield return Tuple.Create(Str(alert, "id"), Str(alert, "at"), Str(item, "title"), Str(item, "description"));

        foreach (var item in Rows(state, "routines").Where(item => Flag(item, "active") && Flag(item, "alert") && !Flag(item, "sample")))
        {
            var weekdays = (Get(item, "days") as IEnumerable) ?? new object[0];
            for (var date = now.Date.AddDays(-1); date <= now.Date; date = date.AddDays(1))
            {
                var key = date.ToString(DateFormat, CultureInfo.InvariantCulture);
                if (String.CompareOrdinal(key, Str(item, "since")) < 0 || !weekdays.Cast<object>().Contains((int)date.DayOfWeek)
                    || Flag(Get(item, "history") as Map, key)) continue;
                yield return Tuple.Create(Str(item, "id"), key + "T" + Str(item, "start"), Str(item, "title"), "Daily routine");
            }
        }
    }

    void DispatchReminders()
    {
        if (state == null || !Flag(Get(state, "settings") as Map, "notifications", true)) return;
        var now = DateTime.Now;
        var cutoff = now.AddDays(-1);
        var changed = false;
        foreach (var alert in Alerts(now))
        {
            DateTime at;
            var key = alert.Item1 + "|" + alert.Item2;
            if (alert.Item1.Length == 0 || sent.ContainsKey(key) || !ReadTime(alert.Item2, out at) || at > now || at < cutoff) continue;
            sent[key] = at;
            changed = true;
            Notify(alert.Item3, alert.Item4);
        }
        foreach (var entry in sent.Where(pair => pair.Value < cutoff).ToArray()) changed |= sent.Remove(entry.Key);
        if (!changed) return;
        try { WriteDocument(ledger, sent.ToDictionary(pair => pair.Key, pair => pair.Value.ToString("yyyy-MM-dd'T'HH:mm", CultureInfo.InvariantCulture))); }
        catch (IOException error) { Debug.WriteLine(error); }
        catch (UnauthorizedAccessException error) { Debug.WriteLine(error); }
    }

    void Notify(string title, string body)
    {
        var tipTitle = title.Length > 60 ? title.Substring(0, 57) + "…" : title;
        var tipBody = String.IsNullOrWhiteSpace(body) ? "Open DayFlow to view this reminder." : body;
        tray.ShowBalloonTip(8000, tipTitle, tipBody.Length > 245 ? tipBody.Substring(0, 242) + "…" : tipBody, ToolTipIcon.Info);
        Send(new Map { { "event", "reminder" }, { "title", title } });
    }

    async Task RunSmoke()
    {
        try
        {
            await web.CoreWebView2.ExecuteScriptAsync(File.ReadAllText(testScript));
            for (var attempt = 0; attempt < 900; attempt++)
            {
                await Task.Delay(150);
                var value = await web.CoreWebView2.ExecuteScriptAsync("window.dayFlowSmoke || null");
                if (value == "null") continue;
                var report = json.DeserializeObject(value) as Map;
                using (var image = File.Create(Path.Combine(root, "dashboard.png")))
                    await web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, image);
                FinishSmoke(Flag(report, "ok") ? 0 : 1, report);
                return;
            }
            FinishSmoke(1, new Map { { "error", "WebView2 smoke test timed out." } });
        }
        catch (Exception error) { FinishSmoke(1, new Map { { "error", error.ToString() } }); }
    }

    void FinishSmoke(int result, Map report)
    {
        Result = result;
        WriteDocument(Path.Combine(root, "smoke-result.json"), report);
        quitting = true;
        Close();
    }
}
