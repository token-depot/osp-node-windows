$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
$f=New-Object Windows.Forms.Form
$f.Text='Token Depot | Mainnet Node'
$f.Font=New-Object Drawing.Font('Segoe UI',10)
$f.ClientSize=New-Object Drawing.Size(600,403)
$f.FormBorderStyle='FixedDialog'
$f.MaximizeBox=$false
$f.StartPosition='CenterScreen'
$f.BackColor=[Drawing.Color]::FromArgb(246,249,251)
function Field($type,$label,$x,$y,$w,$h){
  $c=New-Object "Windows.Forms.$type"
  $c.Text=$label
  $c.SetBounds($x,$y,$w,$h)
  $f.Controls.Add($c)
  return $c
}
$k=Field Label 'TOKEN DEPOT     /     MAINNET                                     WINDOWS 11   x64' 26 22 550 25
$k.ForeColor=[Drawing.Color]::FromArgb(0,99,90)
$t=Field Label 'Kaspa Node v2.3.0' 23 51 556 47
$t.Font=New-Object Drawing.Font('Segoe UI Semibold',22)
$s=Field Label $env:TD_STATUS 26 115 548 86
$s.Font=New-Object Drawing.Font('Segoe UI Semibold',11)
$null=Field Label $env:TD_INFO 26 206 548 96
$exit=Field Button 'Close' 26 328 91 44
$exit.Add_Click({$f.Close()})
$f.CancelButton=$exit
$f.ActiveControl=$exit
if($env:TD_REMOVE -eq 'yes'){
  $remove=Field Button 'Uninstall' 130 328 112 44
  $remove.Add_Click({$f.Tag='uninstall';$f.Close()})
}
if($env:TD_ACTION){
  $go=Field Button $env:TD_ACTION 365 328 208 44
  $go.BackColor=[Drawing.Color]::FromArgb(0,97,89)
  $go.ForeColor=[Drawing.Color]::White
  $go.FlatStyle='Flat'
  $go.Add_Click({$f.Tag='primary';$f.Close()})
}
$null=$f.ShowDialog()
if($f.Tag){$f.Tag}
$f.Dispose()
