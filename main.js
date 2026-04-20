const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Detect Python anchor executable
function findAnchorPath() {
  const candidates = [
    path.join(process.env.LOCALAPPDATA || '', 'Python', 'pythoncore-3.14-64', 'Scripts', 'anchor.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python314', 'Scripts', 'anchor.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python313', 'Scripts', 'anchor.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python312', 'Scripts', 'anchor.exe'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  // Fallback: assume it's on PATH
  return 'anchor';
}

const ANCHOR_PATH = findAnchorPath();

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    frame: true,
    backgroundColor: '#1a0f0a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.once('ready-to-show', () => {
    mainWindow.center();
    mainWindow.show();
    mainWindow.moveTop();
    mainWindow.focus();
  });

  // Open devtools in dev mode to catch errors
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.webContents.on('did-fail-load', (_e, code, desc) => {
    console.error('Failed to load:', code, desc);
  });
}

// IPC: run anchor CLI command
ipcMain.handle('run-anchor', async (_event, args) => {
  return new Promise((resolve) => {
    const proc = spawn(ANCHOR_PATH, args, {
      env: { ...process.env, PYTHONIOENCODING: 'utf-8', COLUMNS: '300' },
      shell: true,
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => { stdout += data.toString('utf-8'); });
    proc.stderr.on('data', (data) => { stderr += data.toString('utf-8'); });

    proc.on('close', (code) => {
      resolve({ stdout, stderr, code });
    });

    proc.on('error', (err) => {
      resolve({ stdout: '', stderr: err.message, code: -1 });
    });
  });
});

// IPC: run arbitrary Python script (for recurring writes)
ipcMain.handle('run-python', async (_event, script, arg) => {
  return new Promise((resolve) => {
    // Find Python executable next to anchor.exe
    const anchorDir = path.dirname(ANCHOR_PATH);
    const pyExeCandidates = [
      path.join(anchorDir, '..', 'python.exe'),  // Scripts/../python.exe
      path.join(anchorDir, 'python.exe'),
      'py',
    ];
    let pyExe = 'py';
    for (const p of pyExeCandidates) {
      if (fs.existsSync(p)) { pyExe = p; break; }
    }
    const args = ['-c', script];
    if (arg) args.push(arg);
    console.log('run-python:', pyExe, args[0].substring(0, 40) + '...');
    const proc = spawn(pyExe, args, {
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      shell: true,
    });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (d) => { stdout += d.toString('utf-8'); });
    proc.stderr.on('data', (d) => { stderr += d.toString('utf-8'); });
    proc.on('close', (code) => resolve({ stdout, stderr, code }));
    proc.on('error', (err) => resolve({ stdout: '', stderr: err.message, code: -1 }));
  });
});

// IPC: file dialog for ingest
ipcMain.handle('select-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select syllabus or document',
    filters: [
      { name: 'Documents', extensions: ['pdf', 'docx', 'md', 'txt'] },
      { name: 'All Files', extensions: ['*'] },
    ],
    properties: ['openFile'],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

// IPC: window controls
ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize();
  else mainWindow?.maximize();
});
ipcMain.on('window-close', () => mainWindow?.close());

app.whenReady().then(() => {
  console.log('App ready, creating window...');
  createWindow();
  console.log('Window created');
}).catch(err => {
  console.error('Startup error:', err);
});

app.on('window-all-closed', () => app.quit());

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});
