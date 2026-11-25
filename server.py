import os
import re
import sys
import time
import tempfile
import threading
import platform
import shutil
import subprocess
from functools import wraps
from socketserver import ThreadingTCPServer


def _clean_action_text(text: str) -> str:
    """Strips mnemonic '&' prefixes while preserving escaped '&&' and standalone ' & ' as '&'."""
    return re.sub(r'&&|&(?=\S)', lambda m: '&' if m.group(0) == '&&' else '', text)


_AMPERSAND_FIX_INSTALLED = False


def install_global_ampersand_fix() -> None:
    """Globally strips mnemonic '&' prefixes across PySide6 actions, menus, buttons, tabs, and group boxes."""
    global _AMPERSAND_FIX_INSTALLED
    if _AMPERSAND_FIX_INSTALLED:
        return

    try:
        from PySide6 import QtGui, QtWidgets
    except ImportError:
        return

    QIcon = QtGui.QIcon

    def _clean_kwargs(kwargs: dict) -> dict:
        for kw in ("text", "title", "label"):
            if kw in kwargs and isinstance(kwargs[kw], str):
                kwargs[kw] = _clean_action_text(kwargs[kw])
        return kwargs

    def _clean_text_or_icon_text(args: tuple, kwargs: dict):
        if args:
            if isinstance(args[0], str):
                args = (_clean_action_text(args[0]),) + args[1:]
            elif len(args) > 1 and isinstance(args[0], QIcon) and isinstance(args[1], str):
                args = (args[0], _clean_action_text(args[1])) + args[2:]
        return args, _clean_kwargs(kwargs)

    def _clean_after_one_arg(args: tuple, kwargs: dict):
        if len(args) > 1:
            if isinstance(args[1], str):
                args = (args[0], _clean_action_text(args[1])) + args[2:]
            elif len(args) > 2 and isinstance(args[1], QIcon) and isinstance(args[2], str):
                args = (args[0], args[1], _clean_action_text(args[2])) + args[3:]
        return args, _clean_kwargs(kwargs)

    def _clean_after_two_args(args: tuple, kwargs: dict):
        if len(args) > 2:
            if isinstance(args[2], str):
                args = (args[0], args[1], _clean_action_text(args[2])) + args[3:]
            elif len(args) > 3 and isinstance(args[2], QIcon) and isinstance(args[3], str):
                args = (args[0], args[1], args[2], _clean_action_text(args[3])) + args[4:]
        return args, _clean_kwargs(kwargs)

    def _wrap_method(cls, method_name: str, cleaner) -> None:
        if cls is None or method_name not in cls.__dict__:
            return
        orig = cls.__dict__[method_name]
        if getattr(orig, "_ampersand_fixed", False):
            return

        @wraps(orig)
        def wrapper(self, *args, **kwargs):
            args, kwargs = cleaner(args, kwargs)
            return orig(self, *args, **kwargs)

        wrapper._ampersand_fixed = True
        setattr(cls, method_name, wrapper)

    # Actions
    QAction = getattr(QtGui, "QAction", None)
    for m in ("__init__", "setText", "setIconText"):
        _wrap_method(QAction, m, _clean_text_or_icon_text)

    # Buttons
    for cls_name in (
        "QAbstractButton",
        "QPushButton",
        "QCheckBox",
        "QRadioButton",
        "QToolButton",
        "QCommandLinkButton",
    ):
        cls = getattr(QtWidgets, cls_name, None)
        for m in ("__init__", "setText"):
            _wrap_method(cls, m, _clean_text_or_icon_text)

    # Menus, menu bars, toolbars, and widget actions
    QMenu = getattr(QtWidgets, "QMenu", None)
    for m in ("__init__", "setTitle", "addAction", "addMenu"):
        _wrap_method(QMenu, m, _clean_text_or_icon_text)

    QMenuBar = getattr(QtWidgets, "QMenuBar", None)
    for m in ("addAction", "addMenu"):
        _wrap_method(QMenuBar, m, _clean_text_or_icon_text)

    _wrap_method(getattr(QtWidgets, "QToolBar", None), "addAction", _clean_text_or_icon_text)
    _wrap_method(getattr(QtWidgets, "QWidget", None), "addAction", _clean_text_or_icon_text)

    # Tabs
    QTabBar = getattr(QtWidgets, "QTabBar", None)
    _wrap_method(QTabBar, "addTab", _clean_text_or_icon_text)
    _wrap_method(QTabBar, "insertTab", _clean_after_one_arg)
    _wrap_method(QTabBar, "setTabText", _clean_after_one_arg)

    QTabWidget = getattr(QtWidgets, "QTabWidget", None)
    _wrap_method(QTabWidget, "addTab", _clean_after_one_arg)
    _wrap_method(QTabWidget, "insertTab", _clean_after_two_args)
    _wrap_method(QTabWidget, "setTabText", _clean_after_one_arg)

    # Group boxes & dialog buttons
    QGroupBox = getattr(QtWidgets, "QGroupBox", None)
    for m in ("__init__", "setTitle"):
        _wrap_method(QGroupBox, m, _clean_text_or_icon_text)

    _wrap_method(getattr(QtWidgets, "QMessageBox", None), "addButton", _clean_text_or_icon_text)
    _wrap_method(getattr(QtWidgets, "QDialogButtonBox", None), "addButton", _clean_text_or_icon_text)

    _AMPERSAND_FIX_INSTALLED = True


install_global_ampersand_fix()

# Re-export key interfaces to preserve backward compatibility as a facade
from config import (
    EXE_DIR,
    BUNDLE_DIR,
    APPDIR,
    LAUNCH_DIR,
    APPIMAGE_PATH,
    APPIMAGE_DIR,
    WEB_DIR,
    DATA_DIR,
    CONFIG_FILES,
    CURRENT_VERSION,
    DEFAULT_SCREENS,
    get_version_from_config,
    parse_screen_count,
    get_clean_env,
    get_data_dir
)
from quiz_store import (
    robust_json_load_file,
    ensure_admin_questions_in_file,
    get_quiz_points,
    update_quiz_index,
    _QUIZ_CACHE
)
from updater import (
    _UPDATE_LOCK,
    _UPDATE_STATUS,
    parse_version_tuple,
    fetch_json_safe,
    check_for_updates,
    download_and_install_update
)
from browser import launch_browser_app
from api_handler import QuizAPIHandler


def keep_screen_awake_virtual_key():
    """Waits 3 seconds after startup, then enters a non-intrusive virtual key once to keep the screen awake."""
    time.sleep(3)
    try:
        if platform.system() == "Windows":
            import ctypes
            # VK_F15 (0x7E) is a non-character virtual function key in Windows.
            # Pressing and releasing it simulates user input without polluting text inputs or altering state.
            VK_F15 = 0x7E
            KEYEVENTF_KEYUP = 0x0002
            ctypes.windll.user32.keybd_event(VK_F15, 0, 0, 0)
            time.sleep(0.05)
            ctypes.windll.user32.keybd_event(VK_F15, 0, KEYEVENTF_KEYUP, 0)

            # Signal Windows kernel that display is required to remain powered on
            ES_CONTINUOUS = 0x80000000
            ES_SYSTEM_REQUIRED = 0x00000001
            ES_DISPLAY_REQUIRED = 0x00000002
            ctypes.windll.kernel32.SetThreadExecutionState(
                ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED
            )
            print("[AWAKE] Virtual key entered after 3 seconds to keep screen awake.")
        elif platform.system() == "Linux":
            if shutil.which("xdotool"):
                subprocess.run(
                    ["xdotool", "key", "XF86WakeUp"],
                    check=False,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL
                )
            print("[AWAKE] Linux display awake event entered.")
    except Exception as e:
        print(f"[AWAKE] Notice: Unable to enter awake virtual key: {e}")


def run_app():
    try:
        httpd = ThreadingTCPServer(("127.0.0.1", 0), QuizAPIHandler)
        assigned_port = httpd.server_address[1]
    except OSError as e:
        print(f"Failed to bind local server address: {e}")
        sys.exit(1)

    server_thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    server_thread.start()

    print("==================================================")
    print("Mr. Cooper's Quiz Server is running locally!")
    print(f"Serving Web Files from: {WEB_DIR}")
    print(f"Serving Quiz Data from: {DATA_DIR}")
    print(f"Background Port: {assigned_port}")
    print(f"Current Version: {CURRENT_VERSION}")
    print(f"Initial Screens Mode: {DEFAULT_SCREENS}")
    print("==================================================")

    update_quiz_index()

    update_thread = threading.Thread(target=check_for_updates, daemon=True)
    update_thread.start()

    # Launch awake background thread to press a virtual key after 3 seconds
    awake_thread = threading.Thread(target=keep_screen_awake_virtual_key, daemon=True)
    awake_thread.start()

    local_url = f"http://127.0.0.1:{assigned_port}/index.html?screens={DEFAULT_SCREENS}"
    warm_profile = os.path.join(tempfile.gettempdir(), "MrCooperAppEdgeProfile")
    os.makedirs(warm_profile, exist_ok=True)

    proc = launch_browser_app(local_url, warm_profile)

    if proc:
        t0 = time.time()
        try:
            proc.wait()
        except KeyboardInterrupt:
            pass

        if time.time() - t0 < 5:
            try:
                while True:
                    time.sleep(1)
            except KeyboardInterrupt:
                pass
    else:
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            pass

    print("\nServer shutting down cleanly...")
    httpd.shutdown()


if __name__ == '__main__':
    run_app()