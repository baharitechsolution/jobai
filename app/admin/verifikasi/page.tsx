'use client';

import React, { useEffect, useState, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  ShieldBan,
  Building2,
  ExternalLink,
  FileText,
  CreditCard,
  CheckCircle2,
  Clock,
  Search,
  Eye,
  X,
  Globe,
  Phone,
  LayoutGrid,
  List,
  AlertCircle,
  RefreshCw,
  Users,
  Briefcase,
  XCircle,
  Edit
} from 'lucide-react';
import { fetchAuth } from '@/lib/api/auth';
import { getMediaUrl } from '@/lib/api';
import { toast } from 'react-hot-toast';
import { DataTable, ColumnDef, Pagination } from '@/components/ui/DataTable';

interface CompanyVerificationItem {
  id: string;
  user_id?: string;
  nama_perusahaan: string;
  industri?: string;
  ukuran?: string;
  deskripsi?: string;
  alamat?: string;
  kota?: string;
  provinsi?: string;
  website_url?: string;
  logo_url?: string;
  no_telepon?: string;
  tahun_berdiri?: string | number;
  nib_number?: string;
  nib_document_url?: string;
  hr_name?: string;
  hr_whatsapp?: string;
  hr_position?: string;
  hr_id_card_url?: string;
  is_verified?: boolean;
  is_banned?: boolean;
  email?: string;
  is_gmail?: boolean;
  status?: string;
  rejection_reason?: string;
  created_at?: string;
}

function AdminVerificationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialSearch = searchParams.get('search') || '';
  const initialStatus = (searchParams.get('status') as 'PENDING' | 'REJECTED' | 'ALL') || 'PENDING';

  const [companies, setCompanies] = useState<CompanyVerificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [activeSearch, setActiveSearch] = useState(initialSearch);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [selectedCompany, setSelectedCompany] = useState<CompanyVerificationItem | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [companyToReject, setCompanyToReject] = useState<CompanyVerificationItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  // Status Filter State (Default: PENDING / Belum Verifikasi)
  const [statusFilter, setStatusFilter] = useState<'PENDING' | 'REJECTED' | 'ALL'>(initialStatus);
  const [currentPage, setCurrentPage] = useState(1);

  const updateUrlParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value && value !== 'PENDING' && value !== '') {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleOpenSecureDocument = async (docUrl?: string) => {
    if (!docUrl) return;
    // Dokumen lama (/uploads/...) tetap dibuka langsung untuk kompatibilitas
    if (!docUrl.includes('/secure-document/') && !docUrl.startsWith('/api/')) {
      window.open(getMediaUrl(docUrl), '_blank', 'noopener,noreferrer');
      return;
    }

    const toastId = toast.loading('Membuka & mendekripsi dokumen...');
    try {
      const res = await fetchAuth(docUrl, { method: 'GET' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Gagal membuka dokumen');
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      toast.dismiss(toastId);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (e: any) {
      toast.error(e?.message || 'Tidak memiliki akses atau dokumen gagal dibuka', { id: toastId });
    }
  };

  // Fetch pending companies with GET search query parameter
  const loadPendingCompanies = async (searchQuery: string = activeSearch) => {
    setIsLoading(true);
    try {
      const q = typeof searchQuery === 'string' ? searchQuery.trim() : '';
      const endpoint = q
        ? `/api/admin/perusahaan/pending?search=${encodeURIComponent(q)}`
        : '/api/admin/perusahaan/pending';
      const res = await fetchAuth(endpoint, { method: 'GET' });
      if (res.ok) {
        const data = await res.json();
        setCompanies(Array.isArray(data) ? data : []);
      } else {
        toast.error('Gagal memuat data Perusahaan/UMKM');
      }
    } catch {
      toast.error('Gagal memuat data Perusahaan/UMKM. Periksa koneksi backend.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const qSearch = searchParams.get('search') || '';
    const qStatus = (searchParams.get('status') as 'PENDING' | 'REJECTED' | 'ALL') || 'PENDING';

    setSearchInput(qSearch);
    setActiveSearch(qSearch);
    setStatusFilter(qStatus);
    loadPendingCompanies(qSearch);
  }, [searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrlParams({ search: searchInput });
  };

  const handleClearSearch = () => {
    setSearchInput('');
    updateUrlParams({ search: '' });
  };

  const handleApprove = async (companyId: string, companyName: string) => {
    if (
      !window.confirm(
        `Setujui akun Perusahaan/UMKM "${companyName || 'ini'}"? Akses dashboard rekrutmen akan langsung aktif.`
      )
    )
      return;

    setApprovingId(companyId);
    try {
      const res = await fetchAuth(`/api/admin/perusahaan/${companyId}/verify`, { method: 'PUT' });
      if (res.ok) {
        toast.success(`Akun "${companyName || 'Perusahaan/UMKM'}" berhasil disetujui!`, { icon: '🎉' });
        if (selectedCompany?.id === companyId) {
          setSelectedCompany(null);
        }
        loadPendingCompanies(activeSearch);
      } else {
        toast.error('Gagal memverifikasi Perusahaan/UMKM');
      }
    } catch {
      toast.error('Terjadi kesalahan saat memverifikasi Perusahaan/UMKM');
    } finally {
      setApprovingId(null);
    }
  };

  const handleOpenRejectModal = (company: CompanyVerificationItem) => {
    setCompanyToReject(company);
    setRejectReason(company.rejection_reason || '');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!companyToReject) return;
    if (!rejectReason.trim()) {
      toast.error('Harap masukkan alasan penolakan.');
      return;
    }

    setIsRejecting(true);
    try {
      const res = await fetchAuth(`/api/admin/perusahaan/${companyToReject.id}/reject`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectReason.trim() })
      });

      if (res.ok) {
        toast.success(
          `Verifikasi "${companyToReject.nama_perusahaan}" berhasil ditolak. Instruksi perbaikan telah dikirimkan ke Perusahaan/UMKM.`,
          { icon: '⚠️' }
        );
        if (selectedCompany?.id === companyToReject.id) {
          setSelectedCompany(null);
        }
        setRejectModalOpen(false);
        setCompanyToReject(null);
        setRejectReason('');
        loadPendingCompanies(activeSearch);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(typeof err.detail === 'string' ? err.detail : 'Gagal menolak verifikasi Perusahaan/UMKM');
      }
    } catch {
      toast.error('Terjadi kesalahan saat memproses penolakan.');
    } finally {
      setIsRejecting(false);
    }
  };

  const handleBanCompany = async (company: CompanyVerificationItem) => {
    const targetUserId = company.user_id;
    if (!targetUserId) {
      toast.error('ID Pengguna tidak ditemukan untuk akun Perusahaan/UMKM ini.');
      return;
    }

    const isBanned = Boolean(company.is_banned);
    const actionLabel = isBanned ? 'Unban (Buka Blokir)' : 'Ban (Blokir Akun)';
    if (
      !window.confirm(
        `Yakin ingin melakukan ${actionLabel} untuk Perusahaan/UMKM "${company.nama_perusahaan || 'ini'}"?`
      )
    )
      return;

    try {
      const res = await fetchAuth(`/api/admin/users/${targetUserId}/ban`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_banned: !isBanned })
      });

      if (res.ok) {
        toast.success(
          `Akun "${company.nama_perusahaan || 'Perusahaan'}" berhasil di-${!isBanned ? 'Banned' : 'Unbanned'}`
        );
        if (selectedCompany?.id === company.id) {
          setSelectedCompany((prev) => (prev ? { ...prev, is_banned: !isBanned } : null));
        }
        loadPendingCompanies(activeSearch);
      } else {
        toast.error('Gagal mengubah status banned pengguna.');
      }
    } catch {
      toast.error('Terjadi kesalahan saat memproses status banned.');
    }
  };

  // Status Counts
  const pendingCount = useMemo(() => companies.filter((c) => c.status !== 'REJECTED').length, [companies]);
  const rejectedCount = useMemo(() => companies.filter((c) => c.status === 'REJECTED').length, [companies]);
  const totalCount = companies.length;

  // Filtered List based on Status Filter
  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      if (statusFilter === 'PENDING') return c.status !== 'REJECTED';
      if (statusFilter === 'REJECTED') return c.status === 'REJECTED';
      return true;
    });
  }, [companies, statusFilter]);

  // Paginated List for Grid View (10 per page)
  const paginatedGridCompanies = useMemo(() => {
    const start = (currentPage - 1) * 10;
    return filteredCompanies.slice(start, start + 10);
  }, [filteredCompanies, currentPage]);

  const handleStatusFilterChange = (filter: 'PENDING' | 'REJECTED' | 'ALL') => {
    updateUrlParams({ status: filter });
    setCurrentPage(1);
  };

  // DataTable Column Definitions
  const tableColumns: ColumnDef<CompanyVerificationItem>[] = [
    {
      key: 'no',
      header: 'No',
      align: 'center',
      className: 'w-10 text-center text-slate-500 dark:text-slate-400 font-medium',
      headerClassName: 'w-10 text-center',
      render: (_, index) => index + 1
    },
    {
      key: 'nama_perusahaan',
      header: 'Perusahaan/UMKM',
      align: 'left',
      render: (c) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-[#1A4B9F] dark:text-blue-400 flex items-center justify-center font-bold text-[11px] shrink-0">
            {c.nama_perusahaan ? c.nama_perusahaan.slice(0, 2).toUpperCase() : <Building2 size={14} />}
          </div>
          <div className="min-w-0">
            <button
              onClick={() => setSelectedCompany(c)}
              className="font-bold text-slate-800 dark:text-white text-xs hover:text-blue-600 dark:hover:text-blue-400 text-left block truncate max-w-[150px] xl:max-w-[185px]"
              title={c.nama_perusahaan || c.email || '-'}
            >
              {c.nama_perusahaan || '-'}
            </button>
            {c.email && (
              <span
                className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block truncate max-w-[150px] xl:max-w-[185px]"
                title={c.email}
              >
                {c.email}
              </span>
            )}
            <div className="flex items-center gap-1 flex-wrap mt-0.5">
              <span
                className="text-[10px] text-slate-400 dark:text-slate-500 block truncate max-w-[130px] xl:max-w-[170px]"
                title={[c.alamat, c.kota, c.provinsi].filter(Boolean).join(', ') || 'Lokasi belum diisi'}
              >
                {[c.alamat, c.kota, c.provinsi].filter(Boolean).join(', ') || 'Lokasi belum diisi'}
              </span>
              {c.email && (
                <span className={`inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-bold whitespace-nowrap ${
                  c.is_gmail || c.email.toLowerCase().includes('@gmail.com')
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                    : 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300'
                }`}>
                  {c.is_gmail || c.email.toLowerCase().includes('@gmail.com') ? 'Gmail (Wajib NIB)' : 'Domain Resmi'}
                </span>
              )}
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'industri_ukuran',
      header: 'Sektor & Skala',
      align: 'left',
      render: (c) => (
        <div>
          <span className="font-semibold text-slate-800 dark:text-slate-200 block truncate max-w-[125px] xl:max-w-[160px]" title={c.industri}>
            {c.industri || '-'}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5" title={c.ukuran}>
            <Users size={10} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate max-w-[115px] xl:max-w-[145px]">{c.ukuran || '-'}</span>
          </span>
        </div>
      )
    },
    {
      key: 'nib',
      header: 'NIB / NPWP',
      align: 'left',
      render: (c) => (
        <div>
          <span className="font-mono font-bold text-slate-800 dark:text-slate-200 block truncate max-w-[115px] xl:max-w-[140px]" title={c.nib_number}>
            {c.nib_number || '-'}
          </span>
          <span className="text-[10px] text-slate-400 block whitespace-nowrap">
            Tahun: {c.tahun_berdiri || '-'}
          </span>
        </div>
      )
    },
    {
      key: 'hr',
      header: 'Perwakilan HRD',
      align: 'left',
      render: (c) => (
        <div className="flex flex-col min-w-0">
          <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[120px] xl:max-w-[145px]" title={c.hr_name}>
            {c.hr_name || '-'}
          </span>
          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
            {c.hr_position && (
              <span className="text-[10px] text-slate-500 capitalize truncate max-w-[70px]">
                {c.hr_position}
              </span>
            )}
            {c.hr_whatsapp && (
              <a
                href={`https://wa.me/${c.hr_whatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-emerald-600 hover:text-emerald-700 font-semibold inline-flex items-center gap-0.5 shrink-0 max-w-[110px] truncate"
                title={`Chat WhatsApp: ${c.hr_whatsapp}`}
              >
                <Phone size={10} className="shrink-0" /> <span className="truncate">{c.hr_whatsapp}</span>
              </a>
            )}
          </div>
        </div>
      )
    },
    {
      key: 'berkas',
      header: 'Berkas',
      align: 'left',
      render: (c) => (
        <div className="flex flex-col gap-1 items-start">
          {c.nib_document_url ? (
            <button
              type="button"
              onClick={() => handleOpenSecureDocument(c.nib_document_url)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-[#1A4B9F] dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-[10px] font-bold border border-blue-200 dark:border-blue-900/60 transition-colors cursor-pointer whitespace-nowrap"
              title="Lihat Berkas NIB / NPWP"
            >
              <FileText size={11} /> NIB <ExternalLink size={9} />
            </button>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-400 whitespace-nowrap">
              NIB -
            </span>
          )}

          {c.hr_id_card_url ? (
            <button
              type="button"
              onClick={() => handleOpenSecureDocument(c.hr_id_card_url)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-[10px] font-bold border border-emerald-200 dark:border-emerald-900/60 transition-colors cursor-pointer whitespace-nowrap"
              title="Lihat Berkas ID Card HRD"
            >
              <CreditCard size={11} /> ID Card <ExternalLink size={9} />
            </button>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-400 whitespace-nowrap">
              ID Card -
            </span>
          )}
        </div>
      )
    },
    {
      key: 'created_at',
      header: 'Tgl Daftar',
      align: 'left',
      render: (c) => {
        if (!c.created_at) {
          return <span className="text-[11px] text-slate-400">-</span>;
        }
        const parsed = new Date(c.created_at);
        if (Number.isNaN(parsed.getTime())) {
          return <span className="text-[11px] text-slate-400">-</span>;
        }
        return (
          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
            {parsed.toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            })}
          </span>
        );
      }
    },
    {
      key: 'status',
      header: 'Status',
      align: 'left',
      render: (c) => (
        <div className="flex flex-col gap-1 items-start">
          {c.is_banned ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 text-[10px] font-bold border border-rose-300 dark:border-rose-800 whitespace-nowrap">
              <ShieldBan size={10} /> BANNED
            </span>
          ) : c.status === 'REJECTED' ? (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 text-[10px] font-bold border border-rose-200 dark:border-rose-800 whitespace-nowrap"
              title={c.rejection_reason || 'Verifikasi ditolak'}
            >
              <XCircle size={10} /> Ditolak
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 text-[10px] font-bold border border-amber-200 dark:border-amber-800 whitespace-nowrap">
              <Clock size={10} /> Belum Verifikasi
            </span>
          )}
        </div>
      )
    },
    {
      key: 'aksi',
      header: 'Aksi',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (c) => {
        const isApproving = approvingId === c.id;
        return c.status === 'REJECTED' ? (
          <div className="flex items-center justify-center gap-1">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 text-[10px] font-bold whitespace-nowrap">
              <Clock size={11} className="animate-pulse text-amber-600 dark:text-amber-400" />
              Menunggu
            </span>
            <button
              onClick={() => setSelectedCompany(c)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Lihat Rincian Lengkap"
            >
              <Eye size={13} />
            </button>
            <button
              onClick={() => handleOpenRejectModal(c)}
              className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800/80 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
              title="Ubah Catatan Penolakan"
            >
              <Edit size={13} />
            </button>
            <button
              onClick={() => handleBanCompany(c)}
              disabled={isApproving || isRejecting}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                c.is_banned
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-800'
                  : 'bg-slate-100 dark:bg-slate-800 text-black dark:text-white hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-600 border-slate-200 dark:border-slate-700'
              }`}
              title={c.is_banned ? 'Unban Akun Perusahaan/UMKM' : 'Ban Akun Perusahaan/UMKM (Spam / Iseng)'}
            >
              {c.is_banned ? (
                <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ShieldBan size={13} className="text-black dark:text-white" />
              )}
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-1">
            <button
              onClick={() => setSelectedCompany(c)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Lihat Rincian Lengkap"
            >
              <Eye size={13} />
            </button>

            <button
              onClick={() => handleApprove(c.id, c.nama_perusahaan)}
              disabled={isApproving || isRejecting}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shadow-xs transition-all disabled:opacity-50 whitespace-nowrap cursor-pointer"
              title="Setujui Akun Perusahaan/UMKM"
            >
              {isApproving ? (
                <RefreshCw size={12} className="animate-spin" />
              ) : (
                <ShieldCheck size={12} />
              )}
              <span>Setujui</span>
            </button>

            <button
              onClick={() => handleOpenRejectModal(c)}
              disabled={isApproving || isRejecting}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 font-bold text-[11px] border border-rose-200 dark:border-rose-800 transition-all disabled:opacity-50 whitespace-nowrap cursor-pointer"
              title="Tolak Verifikasi & Minta Perbaikan Dokumen"
            >
              <XCircle size={12} />
              <span>Tolak</span>
            </button>

            <button
              onClick={() => handleBanCompany(c)}
              disabled={isApproving || isRejecting}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                c.is_banned
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-800'
                  : 'bg-slate-100 dark:bg-slate-800 text-black dark:text-white hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-600 border-slate-200 dark:border-slate-700'
              }`}
              title={c.is_banned ? 'Unban Akun Perusahaan/UMKM' : 'Ban Akun Perusahaan/UMKM (Spam / Iseng)'}
            >
              {c.is_banned ? (
                <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ShieldBan size={13} className="text-black dark:text-white" />
              )}
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-5 font-sans antialiased">
      {/* Top Header Row: Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Verifikasi Legalitas Perusahaan/UMKM
            </h1>
            {!isLoading && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                {filteredCompanies.length} Perusahaan/UMKM
              </span>
            )}
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mt-1">
            Tinjau berkas legalitas (NIB &amp; ID Card HR) dan setujui Perusahaan/UMKM baru yang mendaftar.
          </p>
        </div>

        {/* Action Buttons: View Mode Toggle & Refresh */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shrink-0 shadow-2xs">
            <button
              onClick={() => setViewMode('table')}
              title="Tampilan Tabel Kompak"
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-slate-900 text-white dark:bg-slate-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <List size={15} />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              title="Tampilan Kartu Ringkas"
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-slate-900 text-white dark:bg-slate-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid size={15} />
            </button>
          </div>

          <button
            onClick={() => loadPendingCompanies(activeSearch)}
            disabled={isLoading}
            title="Muat Ulang Data"
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer shadow-2xs"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Filter Card Container: Status Tabs (Left) & Search (Right) */}
      <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
          {/* Left Group: Status Tabs */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('PENDING');
                setCurrentPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-2 cursor-pointer border ${
                statusFilter === 'PENDING'
                  ? 'bg-slate-900 dark:bg-slate-800 text-white border-slate-900 dark:border-slate-700 shadow-2xs'
                  : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Clock size={13} />
              <span>Belum Verifikasi</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  statusFilter === 'PENDING'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                }`}
              >
                {pendingCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('REJECTED');
                setCurrentPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-2 cursor-pointer border ${
                statusFilter === 'REJECTED'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                  : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <XCircle size={13} />
              <span>Ditolak</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  statusFilter === 'REJECTED'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                }`}
              >
                {rejectedCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('ALL');
                setCurrentPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-2 cursor-pointer border ${
                statusFilter === 'ALL'
                  ? 'bg-slate-900 dark:bg-slate-800 text-white border-slate-900 dark:border-slate-700 shadow-2xs'
                  : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Building2 size={13} />
              <span>Semua Status</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  statusFilter === 'ALL'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {totalCount}
              </span>
            </button>
          </div>

          {/* Right Group: Search Form */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 w-full lg:w-auto lg:min-w-[300px] xl:min-w-[360px] lg:ml-auto">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari Perusahaan/UMKM, NIB, PIC..."
                className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-400 text-slate-800 dark:text-slate-200 shadow-2xs font-medium"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  title="Hapus pencarian"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="px-3.5 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-black dark:hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs"
            >
              <Search size={13} />
              <span>Cari</span>
            </button>
          </form>
        </div>
      </div>

      {/* Active Search Filter Banner */}
      {activeSearch && (
        <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-300">
          <div className="flex items-center gap-2">
            <Search size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />
            <span>
              Hasil pencarian untuk: <strong className="font-bold underline">"{activeSearch}"</strong> ({filteredCompanies.length} data ditemukan)
            </span>
          </div>
          <button
            onClick={handleClearSearch}
            className="text-xs text-blue-700 dark:text-blue-400 hover:underline font-bold inline-flex items-center gap-1 shrink-0 ml-3"
          >
            <X size={13} /> Reset Filter
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {viewMode === 'table' ? (
        /* TABLE VIEW (Menggunakan Reusable DataTable Component dengan Pagination 10 Baris) */
        <DataTable<CompanyVerificationItem>
          data={filteredCompanies}
          columns={tableColumns}
          keyExtractor={(item) => String(item.id)}
          isLoading={isLoading}
          pageSize={10}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          compact
          emptyTitle={
            activeSearch
              ? 'Tidak Ada Perusahaan/UMKM Ditemukan'
              : statusFilter === 'REJECTED'
              ? 'Tidak Ada Perusahaan/UMKM Ditolak'
              : 'Tidak Ada Antrean Verifikasi'
          }
          emptyDescription={
            activeSearch
              ? `Tidak ada data Perusahaan/UMKM yang cocok dengan kata kunci "${activeSearch}".`
              : statusFilter === 'REJECTED'
              ? 'Belum ada pendaftaran Perusahaan/UMKM yang berada pada status penolakan.'
              : 'Semua pendaftaran Perusahaan/UMKM telah selesai diverifikasi atau belum ada pendaftaran baru.'
          }
        />
      ) : (
        /* GRID VIEW (Ringkas 2-3 Kolom dengan Pagination) */
        <div className="space-y-4">
          {isLoading ? (
            <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2">
              <RefreshCw size={18} className="animate-spin text-blue-500" />
              <span className="text-sm font-medium">Memuat antrean verifikasi Perusahaan/UMKM...</span>
            </div>
          ) : filteredCompanies.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/40 text-blue-500 rounded-2xl flex items-center justify-center mb-4 border border-blue-100 dark:border-blue-800/60">
                <CheckCircle2 size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                {activeSearch
                  ? 'Tidak Ada Perusahaan/UMKM Ditemukan'
                  : statusFilter === 'REJECTED'
                  ? 'Tidak Ada Perusahaan/UMKM Ditolak'
                  : 'Tidak Ada Antrean Verifikasi'}
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm max-w-sm mt-1.5">
                {activeSearch
                  ? `Tidak ada data Perusahaan/UMKM yang cocok dengan kata kunci "${activeSearch}".`
                  : statusFilter === 'REJECTED'
                  ? 'Belum ada pendaftaran Perusahaan/UMKM yang ditolak.'
                  : 'Semua pendaftaran Perusahaan/UMKM telah selesai diverifikasi.'}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginatedGridCompanies.map((c) => {
                  const isApproving = approvingId === c.id;
                  return (
                    <div
                      key={c.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-400 transition-all flex flex-col justify-between space-y-4"
                    >
                      <div>
                        {/* Top Bar */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-[#1A4B9F] dark:text-blue-400 flex items-center justify-center font-bold text-sm shrink-0">
                              {c.nama_perusahaan ? c.nama_perusahaan.slice(0, 2).toUpperCase() : <Building2 size={18} />}
                            </div>
                            <div className="min-w-0">
                              <h3
                                onClick={() => setSelectedCompany(c)}
                                className="font-bold text-slate-900 dark:text-white text-sm hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer truncate"
                                title={c.nama_perusahaan}
                              >
                                {c.nama_perusahaan || '-'}
                              </h3>
                              {c.email && (
                                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block truncate" title={c.email}>
                                  {c.email}
                                </span>
                              )}
                              <span
                                className="text-[11px] text-slate-400 block truncate"
                                title={[c.alamat, c.kota, c.provinsi].filter(Boolean).join(', ') || 'Lokasi belum diisi'}
                              >
                                {[c.alamat, c.kota, c.provinsi].filter(Boolean).join(', ') || 'Lokasi belum diisi'}
                              </span>
                              {c.created_at && !Number.isNaN(new Date(c.created_at).getTime()) && (
                                <span className="text-[10px] text-slate-400 block mt-0.5">
                                  Daftar:{' '}
                                  {new Date(c.created_at).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric'
                                  })}
                                </span>
                              )}
                            </div>
                          </div>
                          {c.status === 'REJECTED' ? (
                            <span className="shrink-0 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 text-[10px] font-bold border border-rose-200 dark:border-rose-800">
                              Ditolak
                            </span>
                          ) : (
                            <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 text-[10px] font-bold border border-amber-200 dark:border-amber-800">
                              Belum Verifikasi
                            </span>
                          )}
                        </div>

                        {/* Compact Info Grid: Sektor, Ukuran, NIB, PIC */}
                        <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 mt-3.5">
                          <div>
                            <span className="text-slate-400 block text-[10px] font-medium">Sektor Industri</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block" title={c.industri}>
                              {c.industri || '-'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] font-medium">Skala Karyawan</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block" title={c.ukuran}>
                              {c.ukuran || '-'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] font-medium">NIB / NPWP</span>
                            <span className="font-mono font-bold text-slate-800 dark:text-slate-200 truncate block">
                              {c.nib_number || '-'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] font-medium">PIC HR</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">
                              {c.hr_name || '-'}
                            </span>
                          </div>
                        </div>

                        {/* Document Chips */}
                        <div className="flex items-center gap-2 mt-3">
                          {c.nib_document_url ? (
                            <button
                              type="button"
                              onClick={() => handleOpenSecureDocument(c.nib_document_url)}
                              className="flex-1 text-center py-1 px-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#1A4B9F] dark:text-blue-400 hover:bg-blue-100 text-[10px] font-bold border border-blue-200 dark:border-blue-900 inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <FileText size={11} /> Berkas NIB
                            </button>
                          ) : (
                            <span className="flex-1 text-center py-1 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 text-[10px]">
                              NIB (-)
                            </span>
                          )}

                          {c.hr_id_card_url ? (
                            <button
                              type="button"
                              onClick={() => handleOpenSecureDocument(c.hr_id_card_url)}
                              className="flex-1 text-center py-1 px-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 text-[10px] font-bold border border-emerald-200 dark:border-emerald-900 inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <CreditCard size={11} /> ID Card HR
                            </button>
                          ) : (
                            <span className="flex-1 text-center py-1 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 text-[10px]">
                              ID Card (-)
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Bottom Actions */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                        {c.status === 'REJECTED' ? (
                          <>
                            <div className="flex-1 py-2 px-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 min-w-0 truncate">
                              <Clock size={12} className="animate-pulse text-amber-600 dark:text-amber-400 shrink-0" />
                              <span className="truncate">Menunggu upload ulang</span>
                            </div>
                            <button
                              onClick={() => setSelectedCompany(c)}
                              className="py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors shrink-0"
                              title="Lihat Rincian"
                            >
                              <Eye size={13} />
                            </button>
                            <button
                              onClick={() => handleOpenRejectModal(c)}
                              className="py-2 px-2.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold inline-flex items-center justify-center transition-colors shrink-0"
                              title="Ubah Catatan Penolakan"
                            >
                              <Edit size={13} />
                            </button>
                            <button
                              onClick={() => handleBanCompany(c)}
                              disabled={isApproving || isRejecting}
                              className={`p-2 rounded-xl border transition-colors text-xs font-bold inline-flex items-center justify-center shrink-0 ${
                                c.is_banned
                                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-800'
                                  : 'bg-slate-100 dark:bg-slate-800 text-black dark:text-white hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-600 border-slate-200 dark:border-slate-700'
                              }`}
                              title={c.is_banned ? 'Unban Akun Perusahaan/UMKM' : 'Ban Akun Perusahaan/UMKM (Spam / Iseng)'}
                            >
                              {c.is_banned ? (
                                <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <ShieldBan size={14} className="text-black dark:text-white" />
                              )}
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => setSelectedCompany(c)}
                              className="py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors shrink-0"
                              title="Lihat Rincian"
                            >
                              <Eye size={13} />
                            </button>

                            <button
                              onClick={() => handleOpenRejectModal(c)}
                              disabled={isApproving || isRejecting}
                              className="flex-1 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800 text-xs font-bold transition-all inline-flex items-center justify-center gap-1 disabled:opacity-50"
                            >
                              <XCircle size={13} />
                              <span>Tolak</span>
                            </button>

                            <button
                              onClick={() => handleApprove(c.id, c.nama_perusahaan)}
                              disabled={isApproving || isRejecting}
                              className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all inline-flex items-center justify-center gap-1 disabled:opacity-50"
                            >
                              {isApproving ? (
                                <RefreshCw size={13} className="animate-spin" />
                              ) : (
                                <ShieldCheck size={14} />
                              )}
                              <span>Setujui</span>
                            </button>

                            <button
                              onClick={() => handleBanCompany(c)}
                              disabled={isApproving || isRejecting}
                              className={`p-2 rounded-xl border transition-colors text-xs font-bold inline-flex items-center justify-center shrink-0 ${
                                c.is_banned
                                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-800'
                                  : 'bg-slate-100 dark:bg-slate-800 text-black dark:text-white hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-600 border-slate-200 dark:border-slate-700'
                              }`}
                              title={c.is_banned ? 'Unban Akun Perusahaan/UMKM' : 'Ban Akun Perusahaan/UMKM (Spam / Iseng)'}
                            >
                              {c.is_banned ? (
                                <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <ShieldBan size={14} className="text-black dark:text-white" />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Grid Pagination Footer */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-3">
                <Pagination
                  currentPage={currentPage}
                  totalItems={filteredCompanies.length}
                  pageSize={10}
                  onPageChange={setCurrentPage}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* DETAIL MODAL DIALOG */}
      {selectedCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-[#1A4B9F] dark:text-blue-400 flex items-center justify-center font-bold text-base shrink-0">
                  <Building2 size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {selectedCompany.nama_perusahaan || '-'}
                  </h2>
                  <span className="text-xs text-slate-400">
                    {[selectedCompany.industri, selectedCompany.ukuran].filter(Boolean).join(' • ') || 'Profil Perusahaan/UMKM'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setSelectedCompany(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700 dark:text-slate-300">
              {/* Rejection Alert Banner if Rejected */}
              {selectedCompany.status === 'REJECTED' && (
                <div className="p-3.5 bg-amber-50/90 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
                  <Clock size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-xs text-amber-800 dark:text-amber-300">
                      Status: Menunggu Upload Ulang dari Perusahaan/UMKM
                    </span>
                    <span className="text-[11px] text-amber-700 dark:text-amber-400 block mt-0.5">
                      Catatan penolakan sebelumnya: &ldquo;{selectedCompany.rejection_reason || 'Persyaratan dokumen belum lengkap'}&rdquo;.
                    </span>
                  </div>
                </div>
              )}

              {/* Deskripsi */}
              <div>
                <span className="block font-semibold text-slate-400 text-[11px] mb-1">
                  Deskripsi Perusahaan/UMKM
                </span>
                <p className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-800 leading-relaxed font-normal">
                  {selectedCompany.deskripsi || 'Tidak ada deskripsi profil Perusahaan/UMKM.'}
                </p>
              </div>

              {/* Data Grid: Sektor, Karyawan, NIB, Tahun, Kontak HR */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                <div>
                  <span className="font-semibold text-slate-400 text-[10px] block">Sektor Industri</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mt-0.5 text-xs sm:text-sm">
                    <Briefcase size={14} className="text-blue-500 shrink-0" />
                    {selectedCompany.industri || '-'}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 text-[10px] block">Skala / Jumlah Karyawan</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mt-0.5 text-xs sm:text-sm">
                    <Users size={14} className="text-emerald-500 shrink-0" />
                    {selectedCompany.ukuran || '-'}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 text-[10px] block">Nomor NIB / NPWP</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100 text-sm">
                    {selectedCompany.nib_number || '-'}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 text-[10px] block">Tahun Berdiri</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {selectedCompany.tahun_berdiri || '-'}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 text-[10px] block">Nama Perwakilan HRD</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {selectedCompany.hr_name || '-'}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 text-[10px] block">Jabatan HRD</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 capitalize">
                    {selectedCompany.hr_position || '-'}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 text-[10px] block">WhatsApp HRD</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                    {selectedCompany.hr_whatsapp || '-'}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-slate-400 text-[10px] block">Nomor Telepon Kantor</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                    {selectedCompany.no_telepon || '-'}
                  </span>
                </div>

                <div className="sm:col-span-2">
                  <span className="font-semibold text-slate-400 text-[10px] block">Website Resmi</span>
                  {selectedCompany.website_url ? (
                    <a
                      href={
                        selectedCompany.website_url.startsWith('http')
                          ? selectedCompany.website_url
                          : `https://${selectedCompany.website_url}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline inline-flex items-center gap-1 font-semibold"
                    >
                      <Globe size={12} /> {selectedCompany.website_url} <ExternalLink size={10} />
                    </a>
                  ) : (
                    <span>-</span>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <span className="font-semibold text-slate-400 text-[10px] block">Alamat Kantor</span>
                  <span className="leading-relaxed">
                    {[selectedCompany.alamat, selectedCompany.kota, selectedCompany.provinsi]
                      .filter(Boolean)
                      .join(', ') || '-'}
                  </span>
                </div>
              </div>

              {/* Berkas Dokumen Fisik */}
              <div>
                <span className="font-semibold text-slate-400 text-[11px] block mb-2">
                  Dokumen Persyaratan Fisik
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Dokumen NIB */}
                  <div className="p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between gap-2 shadow-xs">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="truncate">
                        <span className="font-bold text-slate-800 dark:text-white block text-xs truncate">
                          Dokumen NIB/NPWP
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {selectedCompany.nib_document_url ? 'File Tersedia' : 'Belum Ada'}
                        </span>
                      </div>
                    </div>

                    {selectedCompany.nib_document_url ? (
                      <button
                        type="button"
                        onClick={() => handleOpenSecureDocument(selectedCompany.nib_document_url)}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold text-[11px] hover:bg-blue-700 transition-colors inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        Buka <ExternalLink size={11} />
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400 px-2">Kosong</span>
                    )}
                  </div>

                  {/* Dokumen ID Card*/}
                  <div className="p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between gap-2 shadow-xs">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
                        <CreditCard size={16} />
                      </div>
                      <div className="truncate">
                        <span className="font-bold text-slate-800 dark:text-white block text-xs truncate">
                          KTP / ID Card HR
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {selectedCompany.hr_id_card_url ? 'File Tersedia' : 'Belum Ada'}
                        </span>
                      </div>
                    </div>

                    {selectedCompany.hr_id_card_url ? (
                      <button
                        type="button"
                        onClick={() => handleOpenSecureDocument(selectedCompany.hr_id_card_url)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold text-[11px] hover:bg-emerald-700 transition-colors inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        Buka <ExternalLink size={11} />
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400 px-2">Kosong</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2.5 bg-slate-50/50 dark:bg-slate-950/40">
              <button
                onClick={() => setSelectedCompany(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors"
              >
                Tutup
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleBanCompany(selectedCompany)}
                  disabled={approvingId === selectedCompany.id || isRejecting}
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all inline-flex items-center gap-1.5 disabled:opacity-50 ${
                    selectedCompany.is_banned
                      ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-black dark:text-white hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-600 border-slate-200 dark:border-slate-700'
                  }`}
                  title={selectedCompany.is_banned ? 'Unban Akun Perusahaan/UMKM' : 'Ban Akun Perusahaan/UMKM (Spam / Iseng)'}
                >
                  {selectedCompany.is_banned ? (
                    <>
                      <ShieldCheck size={15} className="text-emerald-600 dark:text-emerald-400" />
                      <span>Unban</span>
                    </>
                  ) : (
                    <>
                      <ShieldBan size={15} className="text-black dark:text-white" />
                      <span>Ban Akun</span>
                    </>
                  )}
                </button>

                {selectedCompany.status === 'REJECTED' ? (
                  <>
                    <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-xs font-bold inline-flex items-center gap-1.5">
                      <Clock size={13} className="animate-pulse text-amber-600 dark:text-amber-400" />
                      <span>Menunggu upload ulang</span>
                    </div>

                    <button
                      onClick={() => handleOpenRejectModal(selectedCompany)}
                      disabled={isRejecting}
                      className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold transition-colors"
                    >
                      Ubah Alasan
                    </button>

                    <button
                      onClick={() => handleApprove(selectedCompany.id, selectedCompany.nama_perusahaan)}
                      disabled={approvingId === selectedCompany.id || isRejecting}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {approvingId === selectedCompany.id ? (
                        <RefreshCw size={14} className="animate-spin" />
                      ) : (
                        <ShieldCheck size={15} />
                      )}
                      <span>Setujui</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleOpenRejectModal(selectedCompany)}
                      disabled={isRejecting || approvingId === selectedCompany.id}
                      className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800 text-xs font-bold transition-all inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <XCircle size={15} />
                      <span>Tolak Verifikasi</span>
                    </button>

                    <button
                      onClick={() => handleApprove(selectedCompany.id, selectedCompany.nama_perusahaan)}
                      disabled={approvingId === selectedCompany.id || isRejecting}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {approvingId === selectedCompany.id ? (
                        <RefreshCw size={14} className="animate-spin" />
                      ) : (
                        <ShieldCheck size={16} />
                      )}
                      <span>Setujui Akun Perusahaan/UMKM</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REJECT MODAL DIALOG */}
      {rejectModalOpen && companyToReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold shrink-0">
                  <XCircle size={22} />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    Tolak Verifikasi Perusahaan/UMKM
                  </h2>
                  <span className="text-xs text-slate-400">
                    {companyToReject.nama_perusahaan}
                  </span>
                </div>
              </div>
              <button
                onClick={() => {
                  setRejectModalOpen(false);
                  setCompanyToReject(null);
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 text-xs text-slate-700 dark:text-slate-300">
              <div className="p-3.5 bg-rose-50/80 dark:bg-rose-950/30 rounded-xl border border-rose-200/80 dark:border-rose-900/50 text-rose-800 dark:text-rose-300 leading-relaxed">
                <p className="font-semibold flex items-center gap-1.5 mb-1">
                  <AlertCircle size={14} className="shrink-0" />
                  Pemberitahuan Instruksi Otomatis
                </p>
                <span>
                  Alasan yang Anda tulis di bawah akan langsung ditampilkan kepada perwakilan Perusahaan/UMKM di halaman status akun mereka, dan sistem akan menginstruksikan mereka untuk memperbaiki data serta mengunggah ulang dokumen.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Alasan Penolakan <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Tuliskan catatan perbaikan atau alasan penolakan secara spesifik, misalnya: Dokumen NIB buram tidak terbaca, mohon unggah scan PDF resmi yang jelas..."
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-700 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 rounded-xl text-xs outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
                  autoFocus
                />
              </div>

              {/* Quick Template Chips */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-400 block">
                  Pilihan Alasan Cepat (Klik untuk memilih):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Dokumen NIB / NPWP buram atau tidak terbaca dengan jelas.',
                    'Foto ID Card / KTP HR tidak sesuai dengan nama PIC pendaftar.',
                    'Nomor NIB tidak valid atau belum terdaftar resmi di OSS.',
                    'Data profil Perusahaan/UMKM belum lengkap, mohon lengkapi alamat & sektor.',
                    'Website resmi Perusahaan/UMKM tidak dapat diakses atau tidak aktif.'
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setRejectReason(preset)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 text-[10px] text-slate-600 dark:text-slate-300 text-left transition-colors"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5 bg-slate-50/50 dark:bg-slate-950/40">
              <button
                type="button"
                onClick={() => {
                  setRejectModalOpen(false);
                  setCompanyToReject(null);
                }}
                disabled={isRejecting}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={isRejecting || !rejectReason.trim()}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-all inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {isRejecting ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <XCircle size={15} />
                )}
                <span>Kirim Penolakan &amp; Minta Lengkapi Ulang</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminVerificationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[400px] flex items-center justify-center">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <RefreshCw size={16} className="animate-spin text-blue-600" />
            <span>Memuat data verifikasi...</span>
          </div>
        </div>
      }
    >
      <AdminVerificationContent />
    </Suspense>
  );
}
