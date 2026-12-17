' ============================================================
'  ТОЧКА ВХОДА — FORME (Windows)
'  Двойной щелчок по этому файлу. Окно консоли не появляется.
'  Вся логика — в scripts\start.mjs (одна и та же на Windows и macOS).
' ============================================================
Option Explicit
Dim fso, shell, dir, rc
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = dir
rc = shell.Run("cmd /c node scripts\start.mjs", 0, True)
If rc <> 0 Then
  MsgBox "FORME не запустился. Смотрите файл scripts\vhod-log.txt" & vbCrLf & "Если Node.js не установлен — установите LTS с nodejs.org.", vbExclamation, "FORME"
End If
