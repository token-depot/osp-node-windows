//go:build windows

// A disposable controller. Only the service payload persists after Install.
package main

import (
	"archive/zip"
	"bytes"
	_ "embed"
	"fmt"
	"golang.org/x/sys/windows"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"unsafe"
)

//go:embed pilot.zip
var src []byte

func unpack(dir string) error {
	r, err := zip.NewReader(bytes.NewReader(src), int64(len(src)))
	if err != nil {
		return err
	}
	for _, p := range r.File {
		if !filepath.IsLocal(p.Name) || strings.Contains(p.Name, ":") || !p.Mode().IsRegular() {
			return fmt.Errorf("invalid file in package")
		}
		dest := filepath.Join(dir, p.Name)
		if err = os.MkdirAll(filepath.Dir(dest), 0700); err != nil {
			return err
		}
		data, err := p.Open()
		if err != nil {
			return err
		}
		f, err := os.OpenFile(dest, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
		if err != nil {
			data.Close()
			return err
		}
		_, err = io.Copy(f, data)
		x := f.Close()
		data.Close()
		if err != nil {
			return err
		}
		if x != nil {
			return x
		}
	}
	return nil
}
func run() error {
	if !windows.GetCurrentProcessToken().IsElevated() {
		return fmt.Errorf("Right-click the setup file and choose Run as administrator. No changes made.")
	}
	lockname, _ := windows.UTF16PtrFromString("Global\\TokenDepot-OSP-Mainnet-Setup")
	lock, err := windows.CreateMutex(nil, false, lockname)
	if lock != 0 {
		defer windows.CloseHandle(lock)
	}
	if err != nil {
		return fmt.Errorf("Another setup may be running. Close it before trying again.")
	}
	program, err := windows.KnownFolderPath(windows.FOLDERID_ProgramFiles, 0)
	if err != nil {
		return err
	}
	sys, err := windows.GetSystemDirectory()
	if err != nil {
		return err
	}
	dir, err := os.MkdirTemp(program, "TD-Mainnet-Setup-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(dir)
	if len(os.Args) == 1 {
		fmt.Println("Token Depot Mainnet | Preparing temporary setup files...")
	}
	if err = unpack(dir); err != nil {
		return err
	}
	cmd := exec.Command(filepath.Join(dir, "node.exe"), append([]string{filepath.Join(dir, "mainnet.cjs")}, os.Args[1:]...)...)
	cmd.Dir = dir
	cmd.Env = []string{"SystemRoot=" + filepath.Dir(sys), "WINDIR=" + filepath.Dir(sys), "ProgramFiles=" + program,
		"PATH=" + sys, "COMSPEC=" + filepath.Join(sys, "cmd.exe"), "TMP=" + dir, "TEMP=" + dir}
	for _, key := range []string{"ProgramData", "USERPROFILE", "LOCALAPPDATA", "APPDATA", "PROCESSOR_ARCHITECTURE", "NUMBER_OF_PROCESSORS"} {
		cmd.Env = append(cmd.Env, key+"="+os.Getenv(key))
	}
	cmd.Stdin = os.Stdin
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr
	return cmd.Run()
}
func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		if len(os.Args) == 1 {
			if _, ok := err.(*exec.ExitError); !ok {
				msg, _ := windows.UTF16PtrFromString(err.Error())
				title, _ := windows.UTF16PtrFromString("Token Depot | Mainnet")
				windows.NewLazySystemDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(msg)), uintptr(unsafe.Pointer(title)), 0x10)
			}
		}
		os.Exit(1)
	}
}
