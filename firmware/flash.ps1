[CmdletBinding(SupportsShouldProcess)]
param([string]$JLink = 'C:\Program Files\SEGGER\JLink_V966\JLink.exe')
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    foreach ($file in $JLink, 'build/gcc/gnss.hex', 'flash.jlink') {
        if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
            throw "Missing file: $file"
        }
    }
    $options = @('-Device','STM32F103C8','-If','SWD','-Speed','1000',
                 '-AutoConnect','1','-ExitOnError','1','-CommandFile','flash.jlink')
    if ($PSCmdlet.ShouldProcess('STM32F103C8 via J-Link SWD 1000 kHz',
                               'Flash build/gcc/gnss.hex and run')) {
        & $JLink @options
        if ($LASTEXITCODE -ne 0) { throw "J-Link failed: $LASTEXITCODE" }
    }
} finally {
    Pop-Location
}
