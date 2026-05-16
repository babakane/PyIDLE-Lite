import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cookieParser());

  // GitHub OAuth Routes
  app.get('/api/auth/github/url', (req, res) => {
    const clientId = process.env.GITHUB_CLIENT_ID;
    if (!clientId) {
      return res.status(500).json({ error: 'GITHUB_CLIENT_ID not configured' });
    }

    const redirectUri = `${process.env.APP_URL}/auth/github/callback`;
    const scopes = 'repo,user';
    
    const url = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scopes}&state=${Math.random().toString(36).substring(7)}`;
    
    res.json({ url });
  });

  app.get('/auth/github/callback', async (req, res) => {
    const { code } = req.query;
    
    if (!code) {
      return res.send('<h1>Error</h1><p>No code provided</p>');
    }

    try {
      const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
        }),
      });

      const tokenData = await tokenResponse.json();
      
      if (tokenData.access_token) {
        // Set cookie with access token
        res.cookie('github_token', tokenData.access_token, {
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        });

        res.send(`
          <html>
            <body>
              <script>
                if (window.opener) {
                  window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', provider: 'github' }, '*');
                  window.close();
                } else {
                  window.location.href = '/';
                }
              </script>
              <p>Authentication successful. You can close this window.</p>
            </body>
          </html>
        `);
      } else {
        res.status(400).send(`<h1>Error</h1><p>${tokenData.error_description || 'Failed to get access token'}</p>`);
      }
    } catch (error: any) {
      console.error('GitHub OAuth error:', error);
      res.status(500).send('<h1>Internal Server Error</h1>');
    }
  });

  app.get('/api/auth/github/status', (req, res) => {
    const token = req.cookies.github_token;
    res.json({ authenticated: !!token });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('github_token');
    res.json({ success: true });
  });

  // Proxy for GitHub API or authenticated actions if needed
  // For isomorphic-git, we mostly need the token on the client if we do client-side git
  // BUT pushing to GitHub requires CORS or a proxy. GitHub doesn't support CORS for git.
  // We'll need a proxy for git operations or use a CORS proxy.
  // Actually, isomorphic-git can use a proxy. 
  // We'll implement a simple git proxy or just provide the token to the client (less secure but easier for this PWA).
  // SECURE WAY: Proxy the git requests.
  
  app.get('/api/github/token', (req, res) => {
    const token = req.cookies.github_token;
    if (!token) return res.status(401).json({ error: 'Not authenticated' });
    res.json({ token });
  });

  // Vite preview middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
