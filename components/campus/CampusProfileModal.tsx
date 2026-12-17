'use client';

import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, Building2, MapPin, Globe, Award, User, Briefcase, Phone, 
  CheckCircle2, AlertTriangle, ShieldAlert, X, Mail, Lock
} from 'lucide-react';
import { api, parseErrorMessage } from '@/lib/api';
import { toast } from 'react-hot-toast';

interface CampusProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedProfile: any) => void;
  initialData?: {
    nama_kampus?: string;
    email?: string;
    alamat?: string;
    website_url?: string;
    akreditasi?: string;
    logo_url?: string;
    nama_pic?: string;
    jabatan_pic?: string;
    no_telepon_pic?: string;
  };
}

export default function CampusProfileModal({
  isOpen,
  onClose,
  onSuccess,
  initialData = {}
}: CampusProfileModalProps) {
  const [namaKampus, setNamaKampus] = useState(initialData.nama_kampus || '');
  const [email, setEmail] = useState(initialData.email || '');
  const [alamat, setAlamat] = useState(initialData.alamat || '');
  const [websiteUrl, setWebsiteUrl] = useState(initialData.website_url || '');
  const [akreditasi, setAkreditasi] = useState(initialData.akreditasi || 'Unggul (A)');
  const [logoUrl, setLogoUrl] = useState(initialData.logo_url || '');
  const [namaPic, setNamaPic] = useState(initialData.nama_pic || '');
  const [jabatanPic, setJabatanPic] = useState(initialData.jabatan_pic || '');
  const [noTeleponPic, setNoTeleponPic] = useState(initialData.no_telepon_pic || '');
  
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState(false);

  const sanitizeLogoUrl = (url: any): string => {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === '[object Object]') return '';
    return trimmed;
  };

  useEffect(() => {
    setImageError(false);
  }, [logoUrl]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedEmail = localStorage.getItem('user_email') || '';
      if (savedEmail) setEmail(savedEmail);
      const savedName = savedEmail ? localStorage.getItem(`campus_name_${savedEmail}`) : '';
      if (savedName) setNamaKampus(savedName);
      const savedLogo = savedEmail ? localStorage.getItem(`campus_logo_${savedEmail}`) : '';
      if (savedLogo) setLogoUrl(sanitizeLogoUrl(savedLogo));
    }
    if (initialData.nama_kampus !== undefined) setNamaKampus(initialData.nama_kampus);
    if (initialData.email) setEmail(initialData.email);
    if (initialData.alamat) setAlamat(initialData.alamat);
    if (initialData.website_url) setWebsiteUrl(initialData.website_url);
    if (initialData.akreditasi) setAkreditasi(initialData.akreditasi);
    if (initialData.logo_url) setLogoUrl(sanitizeLogoUrl(initialData.logo_url));
    if (initialData.nama_pic) setNamaPic(initialData.nama_pic);
    if (initialData.jabatan_pic) setJabatanPic(initialData.jabatan_pic);
    if (initialData.no_telepon_pic) setNoTeleponPic(initialData.no_telepon_pic);
  }, [initialData]);

  if (!isOpen) return null;

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran gambar logo maksimal 5 MB.');
      return;
    }

    setIsUploadingLogo(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (res.ok && data.url) {
        setLogoUrl(data.url);
        toast.success('Foto / Logo kampus berhasil diunggah ke folder upload!');
      } else {
        const reader = new FileReader();
        reader.onloadend = () => {
          setLogoUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    } catch (_) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!logoUrl.trim()) {
      setError('Unggah Logo / Foto Profil Perguruan Tinggi terlebih dahulu.');
      return;
    }
    if (!namaKampus.trim()) {
      setError('Masukkan nama resmi kampus / institusi Anda.');
      return;
    }
    if (!alamat.trim()) {
      setError('Masukkan alamat kampus utama.');
      return;
    }
    if (!namaPic.trim()) {
      setError('Masukkan nama penanggung jawab (PIC).');
      return;
    }
    if (!noTeleponPic.trim()) {
      setError('Masukkan nomor telepon / WhatsApp PIC.');
      return;
    }

    setIsLoading(true);

    const payload = {
      nama_kampus: namaKampus.trim(),
      alamat: alamat.trim(),
      website_url: websiteUrl.trim(),
      website: websiteUrl.trim(),
      akreditasi: akreditasi.trim(),
      logo_url: logoUrl,
      nama_pic: namaPic.trim(),
      jabatan_pic: jabatanPic.trim(),
      no_telepon_pic: noTeleponPic.trim(),
    };

    try {
      await api.put('/users/profile', payload);
      const email = typeof window !== 'undefined' ? localStorage.getItem('user_email') || '' : '';
      if (email) {
        localStorage.setItem(`campus_profile_completed_${email}`, 'true');
        localStorage.setItem(`campus_name_${email}`, namaKampus.trim());
        localStorage.setItem(`campus_address_${email}`, alamat.trim());
        localStorage.setItem(`campus_website_${email}`, websiteUrl.trim());
        localStorage.setItem(`campus_akreditasi_${email}`, akreditasi.trim());
        localStorage.setItem(`campus_logo_${email}`, logoUrl);
        localStorage.setItem(`campus_pic_name_${email}`, namaPic.trim());
        localStorage.setItem(`campus_pic_jabatan_${email}`, jabatanPic.trim());
        localStorage.setItem(`campus_pic_phone_${email}`, noTeleponPic.trim());
        localStorage.setItem(`campus_profile_data_${email}`, JSON.stringify(payload));
      }
      localStorage.setItem('campus_name', namaKampus.trim());
      localStorage.setItem('campus_address', alamat.trim());
      localStorage.setItem('campus_website', websiteUrl.trim());
      localStorage.setItem('campus_akreditasi', akreditasi.trim());
      localStorage.setItem('campus_logo', logoUrl);
      localStorage.setItem('campus_pic_name', namaPic.trim());
      localStorage.setItem('campus_pic_jabatan', jabatanPic.trim());
      localStorage.setItem('campus_pic_phone', noTeleponPic.trim());
      localStorage.setItem('campus_profile_data', JSON.stringify(payload));
      localStorage.setItem('campus_profile_completed', 'true');
      toast.success('Profil Perguruan Tinggi berhasil dilengkapi! Seluruh fitur Dashboard Kampus telah aktif.');
      onSuccess({ ...payload, logo_url: logoUrl });
      onClose();
    } catch (err: any) {
      const errorMsg = parseErrorMessage(err);
      setError(errorMsg || 'Gagal menyimpan ke database server. Silakan coba beberapa saat lagi.');
      toast.error('Gagal menyimpan profil ke database server: ' + (errorMsg || 'Terjadi kesalahan'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-card text-card-foreground border border-border w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden my-6 animate-in zoom-in-95 duration-200">
        
        {/* Header Ringkas */}
        <div className="bg-[#1A4B9F] px-6 py-5 text-white relative">
          <button 
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="Tutup"
          >
            <X size={16} />
          </button>

          <div className="flex items-center gap-3 pr-8">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white shrink-0">
              <GraduationCap size={20} />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight">
                Lengkapi Profil Kampus
              </h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Lengkapi data singkat di bawah ini untuk mengaktifkan semua fitur dashboard.
              </p>
            </div>
          </div>
        </div>

        {/* Form Body Ringkas */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[78vh] overflow-y-auto custom-scrollbar">
          
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2.5">
              <AlertTriangle size={16} className="shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* Logo + Identitas Kampus */}
          <div className="flex items-center gap-3.5 p-3 bg-muted/30 border border-border rounded-2xl">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border border-border ${
                logoUrl && !imageError
                  ? 'bg-transparent'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
              }`}
            >
              {logoUrl && !imageError ? (
                <img src={logoUrl} alt="Logo Kampus" className="w-full h-full object-contain p-0.5" onError={() => setImageError(true)} />
              ) : (
                <Building2 size={20} />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-foreground">
                Logo Kampus <span className="text-rose-500">*</span>
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {email || 'Akun Universitas Terverifikasi'}
              </p>
            </div>
            <label className="px-3 py-1.5 bg-[#1A4B9F] hover:bg-[#133878] text-white text-xs font-bold rounded-xl cursor-pointer transition-colors shrink-0">
              {isUploadingLogo ? 'Mengunggah...' : 'Pilih Logo'}
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} disabled={isUploadingLogo} />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Nama Resmi Perguruan Tinggi */}
            <div className="sm:col-span-2 space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-foreground">
                  Nama Perguruan Tinggi <span className="text-rose-500">*</span>
                </label>
                {Boolean(initialData.nama_kampus?.trim()) && (
                  <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                    <Lock size={11} className="text-emerald-500" /> Dari registrasi
                  </span>
                )}
              </div>
              <input 
                type="text"
                value={namaKampus}
                onChange={(e) => setNamaKampus(e.target.value)}
                readOnly={Boolean(initialData.nama_kampus?.trim())}
                disabled={Boolean(initialData.nama_kampus?.trim())}
                placeholder="Contoh: Universitas Indonesia"
                className={`w-full px-3.5 py-2 border border-border rounded-xl text-xs font-semibold text-foreground ${
                  initialData.nama_kampus?.trim()
                    ? 'bg-muted/60 cursor-not-allowed select-none opacity-90'
                    : 'bg-muted/30 focus:outline-none focus:border-[#1A4B9F]'
                }`}
                required
              />
            </div>

            {/* Alamat Utama */}
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs font-bold text-foreground">
                Alamat Kampus <span className="text-rose-500">*</span>
              </label>
              <input 
                type="text"
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                placeholder="Jl. Raya Kampus No. 1, Kota..."
                className="w-full px-3.5 py-2 bg-muted/30 border border-border rounded-xl text-xs font-medium text-foreground focus:outline-none focus:border-[#1A4B9F]"
                required
              />
            </div>

            {/* Nama PIC */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-foreground">
                Nama PIC / Admin Kampus <span className="text-rose-500">*</span>
              </label>
              <input 
                type="text"
                value={namaPic}
                onChange={(e) => setNamaPic(e.target.value)}
                placeholder="Contoh: Hendra Wijaya"
                className="w-full px-3.5 py-2 bg-muted/30 border border-border rounded-xl text-xs font-medium text-foreground focus:outline-none focus:border-[#1A4B9F]"
                required
              />
            </div>

            {/* Telepon / WA PIC */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-foreground">
                No. WhatsApp / Telepon <span className="text-rose-500">*</span>
              </label>
              <input 
                type="tel"
                inputMode="numeric"
                maxLength={13}
                value={noTeleponPic}
                onChange={(e) => setNoTeleponPic(e.target.value.replace(/\D/g, '').slice(0, 13))}
                placeholder="081234567890"
                className="w-full px-3.5 py-2 bg-muted/30 border border-border rounded-xl text-xs font-medium text-foreground focus:outline-none focus:border-[#1A4B9F] font-mono"
                required
              />
            </div>

            {/* Website (Opsional) */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-foreground">
                Website <span className="text-muted-foreground font-normal">(Opsional)</span>
              </label>
              <input 
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://kampus.ac.id"
                className="w-full px-3.5 py-2 bg-muted/30 border border-border rounded-xl text-xs font-medium text-foreground focus:outline-none focus:border-[#1A4B9F]"
              />
            </div>

            {/* Akreditasi (Opsional) */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-foreground">
                Akreditasi
              </label>
              <select
                value={akreditasi}
                onChange={(e) => setAkreditasi(e.target.value)}
                className="w-full px-3.5 py-2 bg-muted/30 border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:border-[#1A4B9F] cursor-pointer"
              >
                <option value="Unggul (A)">Unggul / A</option>
                <option value="Baik Sekali (B)">Baik Sekali / B</option>
                <option value="Baik (C)">Baik / C</option>
                <option value="Internasional">Internasional</option>
              </select>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-[#1A4B9F] hover:bg-[#133878] active:bg-[#0f2a5a] text-white font-bold text-xs sm:text-sm rounded-full shadow-md shadow-[#1A4B9F]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 size={16} />
              <span>{isLoading ? 'Menyimpan...' : 'Simpan & Aktifkan Dashboard'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
