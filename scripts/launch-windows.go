// Windows entry point for the portable ZIP. Stage owns the server and update lifecycle.
package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"syscall"
)

// Some ZIP extractors discard the folder attribute Explorer uses for desktop.ini.
func enableFolderIcon(root string) {
	if _, err := os.Stat(filepath.Join(root, "desktop.ini")); err != nil {
		return
	}
	path, err := syscall.UTF16PtrFromString(root)
	if err != nil {
		return
	}
	flags, err := syscall.GetFileAttributes(path)
	if err == nil && flags&syscall.FILE_ATTRIBUTE_READONLY == 0 {
		// On a directory this flag enables shell customization. Files stay writable.
		_ = syscall.SetFileAttributes(path, flags|syscall.FILE_ATTRIBUTE_READONLY)
	}
}

func launch() error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	root := filepath.Join(filepath.Dir(exe), "Koma Stage")
	enableFolderIcon(root)
	entry := filepath.Join(root, "stage", "scripts", "launch.mjs")
	args := append([]string{entry}, os.Args[1:]...)
	cmd := exec.Command(filepath.Join(root, "runtime", "node.exe"), args...)
	cmd.Dir = root
	cmd.Stdin, cmd.Stdout, cmd.Stderr = os.Stdin, os.Stdout, os.Stderr
	cmd.Env = append(os.Environ(),
		"NODE_USE_ENV_PROXY=1",
		"NO_PROXY=localhost,127.0.0.1,"+os.Getenv("NO_PROXY"),
	)
	return cmd.Run()
}

func main() {
	if err := launch(); err != nil {
		code := 1
		if exit, ok := err.(*exec.ExitError); ok {
			code = exit.ExitCode()
		} else {
			fmt.Fprintln(os.Stderr, "启动失败，请确认已解压整个文件夹，启动程序和 Koma Stage 在同一目录。", err)
		}
		if !slices.Contains(os.Args[1:], "--no-browser") {
			fmt.Fprintln(os.Stderr, "按回车键关闭窗口。")
			fmt.Scanln()
		}
		os.Exit(code)
	}
}
