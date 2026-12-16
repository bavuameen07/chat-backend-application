import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import AppToaster from '../components/AppToaster';

export const metadata = {
  title: 'CHIT CHAT — Good conversations. Better connections.',
  description: 'A better place to connect, share ideas, and stay close to the people who matter.',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
};

const themeInitScript = `(() => {
  try {
    const key = 'chit-chat-theme';
    const stored = localStorage.getItem(key);
    const pref = stored === 'dark' || stored === 'light' || stored === 'system' ? stored : 'light';
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolved = pref === 'system' ? (systemDark ? 'dark' : 'light') : pref;
    const root = document.documentElement;
    root.classList.toggle('dark', resolved === 'dark');
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;
  } catch (_) {}
})();`;

export default function RootLayout({ children }) {
  return <html lang="en" suppressHydrationWarning><head>
    <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
    <link rel="preconnect" href="https://fonts.googleapis.com"/>
    <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Spline+Sans+Mono:wght@400;500&family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block" rel="stylesheet"/>
  </head><body><ThemeProvider><AuthProvider>{children}<AppToaster /></AuthProvider></ThemeProvider></body></html>;
}
