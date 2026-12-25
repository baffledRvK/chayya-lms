using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("DayFlow Setup")]
[assembly: AssemblyDescription("Install DayFlow — Your Personal Life Manager")]
[assembly: AssemblyCompany("DayFlow")]
[assembly: AssemblyFileVersion("1.1.0.0")]
[assembly: AssemblyVersion("1.1.0.0")]

static class Setup
{
    const string Registration = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\DayFlow";
    const string Product = "DayFlow";
    const string RuntimeClient = "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
    static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    static readonly string Target = Path.Combine(Local, "Programs", Product);
    static readonly string Shortcut = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), Product + ".lnk");

    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try
        {
            if (args.Length == 2 && args[0] == "--verify")
            {
                var destination = Path.GetFullPath(args[1]);
                if (Directory.Exists(destination) && Directory.GetFileSystemEntries(destination).Length > 0)
                    throw new IOException("Choose an empty verification folder.");
                Extract(destination);
                return 0;
            }
            if (args.Length == 2 && args[0] == "--remove")
            {
                WaitForExit(Int32.Parse(args[1]));
                Remove();
                MessageBox.Show("DayFlow was removed. Your workspace is still stored on this PC.", Product);
                return 0;
            }
            if (args.Length == 1 && args[0] == "--uninstall")
            {
                if (MessageBox.Show("Uninstall DayFlow? Your workspace will be kept.", Product, MessageBoxButtons.OKCancel, MessageBoxIcon.Question)
                    != DialogResult.OK) return 0;
                if (Running()) throw new IOException("Quit DayFlow from its system tray menu, then run uninstall again.");
                var temporary = Path.Combine(Path.GetTempPath(), "DayFlow-Remove-" + Guid.NewGuid().ToString("N") + ".exe");
                File.Copy(Application.ExecutablePath, temporary);
                Process.Start(new ProcessStartInfo(temporary, "--remove " + Process.GetCurrentProcess().Id) { UseShellExecute = false, CreateNoWindow = true });
                return 0;
            }
            if (!Environment.Is64BitOperatingSystem) throw new PlatformNotSupportedException("This DayFlow installer requires 64-bit Windows.");
            Application.Run(new SetupWindow());
            return 0;
        }
        catch (Exception error)
        {
            if (args.Length == 2 && args[0] == "--verify") return 1;
            MessageBox.Show(error.Message, Product, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    static bool Running()
    {
        foreach (var process in Process.GetProcessesByName("DayFlow"))
        {
            using (process)
            {
                try { if (String.Equals(process.MainModule.FileName, Path.Combine(Target, "DayFlow.exe"), StringComparison.OrdinalIgnoreCase)) return true; }
                catch (System.ComponentModel.Win32Exception) { }
                catch (InvalidOperationException) { }
            }
        }
        return false;
    }

    static void WaitForExit(int pid)
    {
        try { using (var process = Process.GetProcessById(pid)) process.WaitForExit(7000); }
        catch (ArgumentException) { }
    }

    static bool HasWebView()
    {
        foreach (var hive in new[] { Registry.LocalMachine, Registry.CurrentUser })
            foreach (var stem in new[] { @"SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\", @"SOFTWARE\Microsoft\EdgeUpdate\Clients\" })
                using (var key = hive.OpenSubKey(stem + RuntimeClient))
                    if (key != null)
                    {
                        Version version;
                        if (Version.TryParse(key.GetValue("pv") as string, out version) && version.Major > 0) return true;
                    }
        return false;
    }

    static void Extract(string directory)
    {
        var root = Path.GetFullPath(directory).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
        Directory.CreateDirectory(root);
        using (var payload = Assembly.GetExecutingAssembly().GetManifestResourceStream("DayFlow.Payload"))
        using (var zip = new ZipArchive(payload, ZipArchiveMode.Read))
            foreach (var entry in zip.Entries)
            {
                if (String.IsNullOrEmpty(entry.Name)) continue;
                var destination = Path.GetFullPath(Path.Combine(root, entry.FullName));
                if (!destination.StartsWith(root, StringComparison.OrdinalIgnoreCase)) throw new IOException("The installer package has an invalid path.");
                Directory.CreateDirectory(Path.GetDirectoryName(destination));
                entry.ExtractToFile(destination, false);
            }
        if (!File.Exists(Path.Combine(root, "DayFlow.exe")) || !File.Exists(Path.Combine(root, "ui", "index.html")))
            throw new IOException("The installer package is incomplete.");
    }

    static void Install()
    {
        if (!HasWebView())
            throw new IOException("DayFlow needs the Microsoft Edge WebView2 Runtime. Install the Evergreen Runtime from Microsoft's WebView2 download page and try again.");
        if (Running()) throw new IOException("Quit DayFlow from its system tray menu, then run setup again.");
        var parent = Path.GetDirectoryName(Target);
        Directory.CreateDirectory(parent);
        var stage = Path.Combine(parent, "DayFlow-install-" + Guid.NewGuid().ToString("N"));
        var backup = stage + "-previous";
        bool promoted = false;
        bool committed = false;
        try
        {
            Extract(stage);
            File.Copy(Application.ExecutablePath, Path.Combine(stage, "Uninstall.exe"));
            if (Directory.Exists(Target)) Directory.Move(Target, backup);
            Directory.Move(stage, Target);
            promoted = true;
            Register();
            committed = true;
        }
        catch
        {
            if (promoted && Directory.Exists(Target)) Directory.Delete(Target, true);
            if (Directory.Exists(backup)) Directory.Move(backup, Target);
            throw;
        }
        finally
        {
            TryClean(stage);
            if (committed) TryClean(backup);
        }
    }

    static void TryClean(string directory)
    {
        if (!Directory.Exists(directory)) return;
        try { Directory.Delete(directory, true); }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    static void Register()
    {
        var executable = Path.Combine(Target, "DayFlow.exe");
        var command = "\"" + Path.Combine(Target, "Uninstall.exe") + "\" --uninstall";
        var shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        var link = shell.GetType().InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { Shortcut });
        try
        {
            var type = link.GetType();
            type.InvokeMember("TargetPath", BindingFlags.SetProperty, null, link, new object[] { executable });
            type.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, link, new object[] { Target });
            type.InvokeMember("Description", BindingFlags.SetProperty, null, link, new object[] { "DayFlow — Your Personal Life Manager" });
            type.InvokeMember("Save", BindingFlags.InvokeMethod, null, link, null);
        }
        finally
        {
            if (Marshal.IsComObject(link)) Marshal.FinalReleaseComObject(link);
            if (Marshal.IsComObject(shell)) Marshal.FinalReleaseComObject(shell);
        }
        using (var key = Registry.CurrentUser.CreateSubKey(Registration))
        {
            key.SetValue("DisplayName", Product);
            key.SetValue("DisplayVersion", "1.1.0");
            key.SetValue("Publisher", Product);
            key.SetValue("InstallLocation", Target);
            key.SetValue("DisplayIcon", executable);
            key.SetValue("UninstallString", command);
            key.SetValue("NoModify", 1, RegistryValueKind.DWord);
            key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
        }
    }

    static void Remove()
    {
        if (Running()) throw new IOException("Quit DayFlow from its system tray menu, then run uninstall again.");
        if (Directory.Exists(Target)) Directory.Delete(Target, true);
        if (File.Exists(Shortcut)) File.Delete(Shortcut);
        Registry.CurrentUser.DeleteSubKeyTree(Registration, false);
    }

    sealed class SetupWindow : Form
    {
        readonly Label status;
        readonly Button main;
        readonly Button cancel;
        bool installed;

        public SetupWindow()
        {
            Text = "DayFlow Setup";
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            ClientSize = new Size(505, 280);
            AutoScaleMode = AutoScaleMode.Dpi;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            StartPosition = FormStartPosition.CenterScreen;
            MaximizeBox = false;
            MinimizeBox = false;
            BackColor = Color.FromArgb(23, 29, 23);
            ForeColor = Color.FromArgb(240, 244, 235);
            Font = new Font("Segoe UI", 10);
            var heading = new Label { Text = "DayFlow", Location = new Point(25, 23), AutoSize = true, Font = new Font("Segoe UI", 26, FontStyle.Bold) };
            var subtitle = new Label { Text = "Your Personal Life Manager", Location = new Point(27, 79), AutoSize = true, ForeColor = Color.FromArgb(202, 234, 142) };
            status = new Label { Text = "Install DayFlow for your Windows account. Setup will add a shortcut to the Start menu.", Location = new Point(27, 118), Size = new Size(450, 71) };
            main = new Button { Text = "Install DayFlow", Location = new Point(330, 219), Size = new Size(147, 36), FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(209, 248, 121), ForeColor = Color.FromArgb(20, 29, 12) };
            if (File.Exists(Path.Combine(Target, "DayFlow.exe")))
            {
                status.Text = "Update DayFlow to 1.1 with Productivity Coach. Quit DayFlow from its tray menu first. Your workspace and settings will be kept.";
                main.Text = "Update DayFlow";
            }
            main.FlatAppearance.BorderSize = 0;
            cancel = new Button { Text = "Cancel", Location = new Point(235, 219), Size = new Size(86, 36), FlatStyle = FlatStyle.Flat };
            main.Click += ClickMain;
            cancel.Click += delegate { Close(); };
            Controls.AddRange(new Control[] { heading, subtitle, status, main, cancel });
            AcceptButton = main;
            CancelButton = cancel;
        }

        void ClickMain(object sender, EventArgs args)
        {
            try
            {
                if (installed)
                {
                    Process.Start(new ProcessStartInfo(Path.Combine(Target, "DayFlow.exe")) { UseShellExecute = true, WorkingDirectory = Target });
                    Close();
                    return;
                }
                main.Enabled = false;
                status.Text = "Installing DayFlow…";
                Refresh();
                Install();
                installed = true;
                status.Text = "DayFlow is ready. Open your personal workspace to start planning.";
                main.Text = "Open DayFlow";
                cancel.Text = "Close";
            }
            catch (Exception error) { status.Text = error.Message; }
            finally { main.Enabled = true; }
        }
    }
}
