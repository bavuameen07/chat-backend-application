'use client';
import { Toaster } from 'sonner';
import { useTheme } from '../context/ThemeContext';

export default function AppToaster() {
  const { resolved } = useTheme();
  return <Toaster theme={resolved === 'dark' ? 'dark' : 'light'} position="top-right" richColors />;
}
