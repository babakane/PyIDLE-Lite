import { useEffect, useState, useCallback, useRef } from 'react';

declare global {
  interface Window {
    loadPyodide: (config: { indexURL: string }) => Promise<any>;
  }
}

export function usePython() {
  const [pyodide, setPyodide] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<string>('');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    async function initPyodide() {
      try {
        if (!window.loadPyodide) {
           // Wait a bit if script is still loading
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        if (!window.loadPyodide) {
          throw new Error('Pyodide script not found. Please check your internet connection.');
        }

        const py = await window.loadPyodide({
          indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.2/full/"
        });
        
        await py.loadPackage(["micropip"]);
        
        // Patch networking for libraries like openai/requests/httpx
        await py.runPythonAsync(`
import micropip
await micropip.install('pyodide-http')
import pyodide_http
pyodide_http.patch_all()

# Create a hidden environment directory structure
import os
import sys
env_path = "/project/.venv/lib/python3.12/site-packages"
os.makedirs(env_path, exist_ok=True)
if env_path not in sys.path:
    sys.path.append(env_path)
`);
        
        setPyodide(py);
        setIsReady(true);
      } catch (err) {
        console.error("Pyodide init error:", err);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setIsLoading(false);
      }
    }

    initPyodide();
  }, []);

  const runCode = useCallback(async (code: string) => {
    if (!pyodide) return { success: false, error: 'Pyodide not loaded' };
    
    try {
      // Direct stdout/stderr redirection
      await pyodide.runPythonAsync(`
import sys
import io
sys.stdout = io.StringIO()
sys.stderr = io.StringIO()
`);

      await pyodide.runPythonAsync(code);
      
      const stdout = await pyodide.runPythonAsync("sys.stdout.getvalue()");
      const stderr = await pyodide.runPythonAsync("sys.stderr.getvalue()");
      
      return { 
        success: true, 
        output: stdout || '', 
        error: stderr || null 
      };
    } catch (err) {
      // If code itself fails, sys.stderr might have something or we catch the error
      let stderr = '';
      try {
        stderr = await pyodide.runPythonAsync("sys.stderr.getvalue()");
      } catch (e) {}

      return { 
        success: false, 
        error: stderr || (err instanceof Error ? err.message : String(err)) 
      };
    }
  }, [pyodide]);

  const installPackage = useCallback(async (pkg: string) => {
    if (!pyodide) return { success: false, error: 'Pyodide not loaded' };
    try {
      await pyodide.runPythonAsync(`
import micropip
await micropip.install('${pkg}')
`);
      return { success: true };
    } catch (err) {
      console.error(`Failed to install ${pkg}:`, err);
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    }
  }, [pyodide]);

  const getVariables = useCallback(async () => {
    if (!pyodide) return [];
    try {
      const varsJson = await pyodide.runPythonAsync(`
import json
import types

def get_vars():
    exclude = ['sys', 'io', 'json', 'types', 'get_vars', '__name__', '__doc__', '__package__', '__loader__', '__spec__', '__annotations__', '__builtins__', 'micropip']
    res = []
    for name, value in globals().items():
        if name not in exclude and not name.startswith('_'):
            try:
                val_str = str(value)
                if len(val_str) > 50: val_str = val_str[:47] + '...'
                res.append({
                    "name": name,
                    "type": type(value).__name__,
                    "value": val_str
                })
            except:
                pass
    return json.dumps(res)

get_vars()
`);
      return JSON.parse(varsJson);
    } catch (err) {
      console.error("Variable inspection error:", err);
      return [];
    }
  }, [pyodide]);

  return { pyodide, isLoading, isReady, error, runCode, installPackage, getVariables };
}
