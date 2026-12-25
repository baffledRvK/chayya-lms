param(
    [string] $WebView2Sdk,
    [string] $OutputDirectory = (Join-Path $PSScriptRoot 'build')
)

$ErrorActionPreference = 'Stop'
$source = $PSScriptRoot
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$build = [IO.Path]::GetFullPath($OutputDirectory)
$app = Join-Path $build 'app'
$icon = Join-Path $build 'DayFlow.ico'
$manifest = Join-Path $source 'native/DayFlow.manifest'
$sdkVersion = '1.0.2365.46'
if (!(Test-Path -LiteralPath $compiler)) { throw 'The Windows .NET Framework C# compiler was not found.' }
New-Item -ItemType Directory -Force -Path $build,$app | Out-Null

if (!$WebView2Sdk) {
    $WebView2Sdk = Join-Path $build "webview2-$sdkVersion"
    if (!(Test-Path -LiteralPath (Join-Path $WebView2Sdk 'runtimes/win-x64/native/WebView2Loader.dll'))) {
        $package = Join-Path $build "webview2-$sdkVersion.zip"
        Invoke-WebRequest -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$sdkVersion/microsoft.web.webview2.$sdkVersion.nupkg" -OutFile $package
        Expand-Archive -LiteralPath $package -DestinationPath $WebView2Sdk -Force
    }
}
$managed = @('lib/net462', 'lib/net472', 'lib/net45', '.') | ForEach-Object {
    Join-Path $WebView2Sdk $_
} | Where-Object {
    Test-Path -LiteralPath (Join-Path $_ 'Microsoft.Web.WebView2.WinForms.dll')
} | Select-Object -First 1
$loader = Join-Path $WebView2Sdk 'runtimes/win-x64/native/WebView2Loader.dll'
if (!$managed) { throw "Managed WebView2 SDK assemblies were not found in $WebView2Sdk." }
if (!(Test-Path -LiteralPath $loader)) { $loader = Join-Path $WebView2Sdk 'WebView2Loader.dll' }
$core = Join-Path $managed 'Microsoft.Web.WebView2.Core.dll'
$forms = Join-Path $managed 'Microsoft.Web.WebView2.WinForms.dll'
foreach ($dependency in @($core, $forms, $loader)) {
    if (!(Test-Path -LiteralPath $dependency)) { throw "Required WebView2 SDK file missing: $dependency" }
}

function Compile([string[]] $Arguments) {
    & $compiler /nologo /optimize+ /codepage:65001 @Arguments
    if ($LASTEXITCODE -ne 0) { throw 'C# compilation failed.' }
}

$iconTool = Join-Path $build 'MakeIcon.exe'
Compile @('/target:exe', "/out:$iconTool", '/r:System.Drawing.dll', (Join-Path $source 'native/MakeIcon.cs'))
& $iconTool $icon
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $icon)) { throw 'Icon generation failed.' }

$desktop = Join-Path $app 'DayFlow.exe'
$shared = @('/target:winexe', '/platform:x64', '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll', "/win32icon:$icon", "/win32manifest:$manifest")
Compile ($shared + @("/out:$desktop", '/r:System.Web.Extensions.dll', "/r:$core", "/r:$forms", (Join-Path $source 'native/DayFlow.cs')))
Copy-Item -LiteralPath $core,$forms,$loader -Destination $app
Copy-Item -LiteralPath (Join-Path $source 'ui') -Destination $app -Recurse -Force
Copy-Item -LiteralPath (Join-Path $source 'THIRD-PARTY.txt') -Destination $app

$payload = Join-Path $build 'DayFlow-payload.zip'
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path -LiteralPath $payload) { Remove-Item -LiteralPath $payload }
[IO.Compression.ZipFile]::CreateFromDirectory($app, $payload, [IO.Compression.CompressionLevel]::Optimal, $false)
$setup = Join-Path $build 'DayFlow-Setup-x64.exe'
Compile ($shared + @("/out:$setup", "/resource:$payload,DayFlow.Payload", '/r:System.IO.Compression.dll', '/r:System.IO.Compression.FileSystem.dll', (Join-Path $source 'native/Setup.cs')))
Write-Output $setup
