'use client';
import Link from 'next/link';
import BrandMark from './BrandMark';
import { useAuth } from '../context/AuthContext';

export default function BrandLink({ size = 32, textClass = '', className = '' }) {
  const { user } = useAuth();
  return <Link href={user ? '/chat' : '/login'} className={className}><BrandMark size={size} textClass={textClass} /></Link>;
}
