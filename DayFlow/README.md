# DayFlow 1.1 — Your Personal Life Manager

DayFlow is an offline Windows desktop application for daily planning, routines, notes, coursework, reminders, and productivity tracking. The desktop window uses WinForms and the Microsoft Edge WebView2 Runtime. All interface assets ship with the application.

## Install and open

Run `DayFlow-Setup-x64.exe`, choose **Install DayFlow**, and open DayFlow from setup or the Start menu. The unsigned installer runs for the current Windows user and requires no administrator rights. It targets x64 Windows 10 and 11 with .NET Framework 4.8 and the [Microsoft Edge WebView2 Evergreen Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

- Start on **Overview**. Drag the 3D orbit or focus it and use the arrow keys. Select **Customize** to reorder or hide widgets.
- Use **Daily Tasks** to pick a date. Select **Manual order** to drag tasks, and use row actions to duplicate, move, or delete them. Search matches titles, descriptions, categories, tags, and checklist items.
- Use **Daily Routines** to set repeat days and check items off for the selected date. A streak counts consecutive scheduled days.
- Expand **Checklist**, **Reminders**, **Attachments**, or **Website links** in a task editor. DayFlow copies attachments into the local workspace.
- Open **Settings** to personalize the theme, text, greetings, and motion, or clear the first-run sample items.
- Closing the window normally leaves DayFlow in the system tray. Use **Quit DayFlow** from the tray menu to stop the app and its reminders. Windows notification settings determine whether banners are shown.
- Press **Ctrl+N** to add a task, **Ctrl+K** to search, **Ctrl+Z** to undo an edit, and **F11** to toggle full screen.

DayFlow saves workspace data to `%LOCALAPPDATA%\DayFlow\Workspace`. The Settings app can uninstall DayFlow from **Apps → Installed apps**. Uninstall keeps your workspace. Quit DayFlow from the tray before updating, uninstalling, or copying the workspace folder for a backup.

## Productivity Coach

To update an existing installation, quit from the tray, run the new setup and choose **Update DayFlow**. The coach uses the same local workspace as DayFlow 1.0. Your tasks, notes, settings and attachments stay in place.

Open **Productivity Coach** from the sidebar or press **Alt+3**. Select **Ask coach** on Overview to jump straight to the question field.

- **Daily brief** prioritizes upcoming deadlines, overdue items, sessions in progress and habits. Use **Break it down** on a suggested task with an empty checklist to draft a set of steps. Edit them in the task editor before you save.
- **Ask coach** understands questions such as “What’s due tomorrow?”, “I have 15 minutes”, “How are my routines going?” and “Am I overloaded?”. It uses local rules and checklist templates. It can only answer supported planning questions. Questions stay in memory and are discarded when you quit.
- **Focus** starts a timer and moves a task to In progress. You can pause, resume or end the session without completing the task. The timer stays visible across pages and stops when you quit the app. Studying for an exam leaves the actual exam open.
- **Plan my day** offers blocks for unscheduled tasks on the chosen day and prep for pending coursework in the next week. It keeps existing times and uses your task estimates. The defaults are 25 minutes for unestimated tasks and study blocks, 15 minutes for timed routines and an hour for timed exams. The planner leaves five minutes after each proposed block before suggesting another. Review the suggestions, deselect any you want to skip, then choose **Apply plan**. One **Ctrl+Z** reverses the whole change. Completing a study task leaves its coursework in Assignments & Exams.
- **Task board** shares data with Daily Tasks. Drag a card between columns or use its status menu. Switch between today, the next seven days and all dates, or filter by category.
- **Weekly review** counts tasks on the dates you completed them, plus daily routine check-ins. **Review in Notes** opens an editable reflection with upcoming deadlines. Returning on the same day reopens your saved reflection.

## Build from source

From this directory, run the following in PowerShell. The script uses the Windows .NET Framework compiler and fetches the pinned Microsoft WebView2 SDK from NuGet. You can supply an already extracted SDK folder with `-WebView2Sdk` for an offline build.

```powershell
./build.ps1 -OutputDirectory ./build
```

The output directory contains the application files and `DayFlow-Setup-x64.exe`. For the model tests, run `node --test tests/model.test.js tests/coach.test.js` with Node.js 20 or later. The desktop tests execute inside the packaged WebView2 window with an isolated workspace.

```powershell
$testWorkspace = Join-Path $PWD 'desktop-test'
$testScript = (Resolve-Path './tests/desktop-smoke.js').Path
Start-Process './build/app/DayFlow.exe' -ArgumentList @('--smoke', ('"' + $testWorkspace + '"'), ('"' + $testScript + '"')) -Wait
Get-Content (Join-Path $testWorkspace 'smoke-result.json')
```

For manual desktop testing, launch the same executable with `--preview` followed by the path to a temporary workspace directory. This gives you a separate set of tasks and preferences.

Run `tests/reopen-smoke.js` on the same test workspace as `desktop-smoke.js`. Use a separate fresh test workspace for `tests/coach-smoke.js` followed by `tests/coach-reopen.js`. The coach test can also start with a copy of an unedited 1.0 sample workspace to check upgrade compatibility. These scripts edit test data, so use an isolated directory.
