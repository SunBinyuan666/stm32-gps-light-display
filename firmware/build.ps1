param([string]$Arm='C:\Keil_v5\ARM',[string]$Pack="$Arm\PACK")
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$bin="$Arm\ARMCLANG\bin"
$device="$Pack\Keil\STM32F1xx_DFP\2.2.0\Device"
$core="$Pack\ARM\CMSIS\5.8.0\CMSIS\Core\Include"
New-Item -ItemType Directory -Force build | Out-Null
function Invoke-BuildStep($tool, [string[]]$options) {
    & "$bin\$tool.exe" @options
    if ($LASTEXITCODE -ne 0) { throw "$tool failed" }
}
Invoke-BuildStep armasm @('--cpu=Cortex-M3','--apcs=interwork','-o','build/startup.o',"$device\Source\ARM\startup_stm32f10x_md.s")
$objects=@('build/startup.o')
foreach ($unit in 'board','main','app','nmea','lcd') {
    Invoke-BuildStep armclang @('--target=arm-arm-none-eabi','-mcpu=cortex-m3','-mthumb','-std=c11','-Os','-g','-Wall','-Wextra','-DSTM32F10X_MD',"-I$device\Include","-I$core",'-c',"$unit.c",'-o',"build/$unit.o")
    $objects+="build/$unit.o"
}
Invoke-BuildStep armlink (@('--cpu=Cortex-M3','--scatter=f103.sct','--entry=Reset_Handler','--info=sizes','--map','--list=build/gnss.map','-o','build/gnss.axf')+$objects)
Invoke-BuildStep fromelf @('--i32combined','--output=build/gnss.hex','build/gnss.axf')
Invoke-BuildStep fromelf @('--bincombined','--output=build/gnss.bin','build/gnss.axf')
Get-Item build/gnss.hex, build/gnss.bin | Select-Object Name,Length
