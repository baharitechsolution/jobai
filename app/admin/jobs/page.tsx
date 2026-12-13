'use client';

import React, { useEffect, useState, useMemo, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  Search,
  Briefcase,
  Building2,
  MapPin,
  Eye,
  Ban,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Filter,
  X,
  Clock,
  Users,
  Calendar,
  ChevronDown
} from 'lucide-react';
import { fetchAuth } from '@/lib/api/auth';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { DataTable, ColumnDef } from '@/components/ui/DataTable';

interface JobItem {
  id: string;
  judul_posisi: string;
  tipe_pekerjaan: string;
  lokasi_kerja?: string;
  kota: string;
  status: string;
  gaji_min?: number;
  gaji_max?: number;
  tampilkan_gaji?: boolean;
  openings_count?: number;
  created_at: string;
  perusahaan?: {
    nama_perusahaan: string;
    logo_url?: string;
    kota?: string;
  };
  kategori?: {
    nama_kategori: string;
  };
}

const MONTH_OPTIONS = [
  { value: 'all', label: 'Semua Bulan' },
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

function AdminJobsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Filters & Search
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || '');
  const [filterType, setFilterType] = useState(searchParams.get('type') || '');
  const [filterYear, setFilterYear] = useState<string>(searchParams.get('year') || 'all');
  const [filterMonth, setFilterMonth] = useState<string>(searchParams.get('month') || 'all');
  const [filterDate, setFilterDate] = useState<string>(searchParams.get('date') || '');
  const [isPeriodOpen, setIsPeriodOpen] = useState(false);
  const periodDropdownRef = useRef<HTMLDivElement>(null);
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [activeSearch, setActiveSearch] = useState(searchParams.get('search') || '');
  const [currentPage, setCurrentPage] = useState(1);

  // Confirm Modal
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    jobId: string;
    jobTitle: string;
    currentStatus: string;
  }>({
    isOpen: false,
    jobId: '',
    jobTitle: '',
    currentStatus: ''
  });

  const loadJobs = async (searchQuery: string = activeSearch, statusQuery: string = filterStatus) => {
    setIsLoading(true);
    try {
      const apiParams = new URLSearchParams();
      apiParams.append('limit', '200');
      apiParams.append('include_all', 'true');
      if (statusQuery) apiParams.append('status', statusQuery);
      if (searchQuery.trim()) apiParams.append('search', searchQuery.trim());

      const res = await fetchAuth(`/api/jobs?${apiParams.toString()}`);
      if (!res.ok) throw new Error('Failed to load jobs');
      const data = await res.json();
      const jobsData = Array.isArray(data) ? data : data.data || [];
      setJobs(jobsData);
    } catch (error) {
      toast.error('Gagal memuat data lowongan pekerjaan');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    loadJobs(activeSearch, filterStatus);
  }, [filterStatus]);

  useEffect(() => {
    if (!isPeriodOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (periodDropdownRef.current && !periodDropdownRef.current.contains(e.target as Node)) {
        setIsPeriodOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPeriodOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isPeriodOpen]);

  const updateUrlParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value && value !== 'all') {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(searchInput);
    setCurrentPage(1);
    updateUrlParams({ search: searchInput });
    loadJobs(searchInput, filterStatus);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveSearch('');
    setFilterStatus('');
    setFilterType('');
    setFilterYear('all');
    setFilterMonth('all');
    setFilterDate('');
    setCurrentPage(1);
    updateUrlParams({
      search: '',
      status: '',
      type: '',
      year: 'all',
      month: 'all',
      date: ''
    });
    loadJobs('', '');
  };

  const openConfirmDialog = (job: JobItem) => {
    setConfirmDialog({
      isOpen: true,
      jobId: job.id,
      jobTitle: job.judul_posisi,
      currentStatus: job.status
    });
  };

  const handleUpdateStatus = async () => {
    if (!confirmDialog.jobId) return;

    const newStatus = confirmDialog.currentStatus === 'active' ? 'closed' : 'active';
    const actionName = newStatus === 'active' ? 'mengaktifkan' : 'menutup';

    setIsUpdatingStatus(true);
    try {
      const res = await fetchAuth(`/api/jobs/${confirmDialog.jobId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Gagal ${actionName} lowongan`);
      }

      toast.success(`Status lowongan berhasil diubah menjadi ${newStatus === 'active' ? 'Aktif' : 'Ditutup'}`);
      loadJobs(activeSearch, filterStatus);
    } catch (error: any) {
      toast.error(error.message || `Gagal mengubah status`);
    } finally {
      setIsUpdatingStatus(false);
      setConfirmDialog({ isOpen: false, jobId: '', jobTitle: '', currentStatus: '' });
    }
  };

  // Client-side additional filtering (Type & Period: Year/Month/Date)
  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      const matchType = filterType ? j.tipe_pekerjaan.toLowerCase() === filterType.toLowerCase() : true;
      const matchLocalSearch = activeSearch
        ? j.judul_posisi.toLowerCase().includes(activeSearch.toLowerCase()) ||
          (j.perusahaan?.nama_perusahaan || '').toLowerCase().includes(activeSearch.toLowerCase()) ||
          (j.kota || '').toLowerCase().includes(activeSearch.toLowerCase())
        : true;

      // Period Filter Logic
      let matchPeriod = true;
      if (j.created_at) {
        const createdDate = new Date(j.created_at);
        if (!isNaN(createdDate.getTime())) {
          if (filterDate) {
            const yyyy = createdDate.getFullYear();
            const mm = String(createdDate.getMonth() + 1).padStart(2, '0');
            const dd = String(createdDate.getDate()).padStart(2, '0');
            const dateStr = `${yyyy}-${mm}-${dd}`;
            matchPeriod = dateStr === filterDate;
          } else {
            if (filterYear !== 'all') {
              matchPeriod = matchPeriod && createdDate.getFullYear().toString() === filterYear;
            }
            if (filterMonth !== 'all') {
              matchPeriod = matchPeriod && (createdDate.getMonth() + 1).toString() === filterMonth;
            }
          }
        }
      }

      return matchType && matchLocalSearch && matchPeriod;
    });
  }, [jobs, filterType, activeSearch, filterYear, filterMonth, filterDate]);

  // Year options generated from current year back to 2024
  const yearOptions = useMemo(() => {
    const years = [{ value: 'all', label: 'Semua Tahun' }];
    const thisYear = new Date().getFullYear();
    for (let y = thisYear; y >= 2024; y--) {
      years.push({ value: y.toString(), label: y.toString() });
    }
    return years;
  }, []);

  // Metric Stats (mengikuti data yang tampil)
  const metrics = useMemo(() => {
    const total = filteredJobs.length;
    const active = filteredJobs.filter((j) => j.status === 'active' || j.status === 'published').length;
    const closed = filteredJobs.filter((j) => j.status === 'closed' || j.status === 'draft').length;
    const uniqueCompanies = new Set(
      filteredJobs.map((j) => j.perusahaan?.nama_perusahaan).filter(Boolean)
    ).size;

    return { total, active, closed, uniqueCompanies };
  }, [filteredJobs]);

  const isDateFiltered = Boolean(
    (filterYear && filterYear !== 'all') ||
    (filterMonth && filterMonth !== 'all') ||
    filterDate
  );

  const periodButtonLabel = useMemo(() => {
    if (filterDate) {
      const parsed = new Date(`${filterDate}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
      }
      return filterDate;
    }
    const hasMonth = filterMonth && filterMonth !== 'all';
    const hasYear = filterYear && filterYear !== 'all';
    const monthLabel = MONTH_OPTIONS.find((m) => m.value === filterMonth)?.label || filterMonth;
    if (hasMonth && hasYear) return `${monthLabel} ${filterYear}`;
    if (hasMonth) return `Bulan ${monthLabel}`;
    if (hasYear) return `Tahun ${filterYear}`;
    return 'Semua Periode';
  }, [filterDate, filterMonth, filterYear]);

  const handleClearDateFilter = () => {
    setFilterYear('all');
    setFilterMonth('all');
    setFilterDate('');
    setCurrentPage(1);
    updateUrlParams({ year: 'all', month: 'all', date: '' });
  };

  // Format Salary
  const formatSalary = (min?: number, max?: number, isPublic?: boolean) => {
    if (isPublic === false || (!min && !max)) return 'Dirahasiakan';
    const fmt = (num: number) => `Rp ${(num / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
    if (min && max) return `${fmt(min)} - ${fmt(max)}`;
    if (min) return `Min ${fmt(min)}`;
    if (max) return `Hingga ${fmt(max)}`;
    return 'Dirahasiakan';
  };

  // DataTable Column Definitions
  const tableColumns: ColumnDef<JobItem>[] = [
    {
      key: 'no',
      header: 'No',
      align: 'center',
      className: 'w-10 text-center text-slate-500 dark:text-slate-400 font-semibold',
      headerClassName: 'w-10 text-center',
      render: (_, index) => (currentPage - 1) * 10 + index + 1
    },
    {
      key: 'judul_posisi',
      header: 'Lowongan & Posisi',
      align: 'left',
      render: (job) => (
        <div className="flex flex-col min-w-0 max-w-[160px] xl:max-w-[220px]">
          <span className="font-bold text-slate-900 dark:text-white text-xs truncate" title={job.judul_posisi}>
            {job.judul_posisi}
          </span>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
              ID: {job.id.substring(0, 8)}...
            </span>
            {job.kategori?.nama_kategori && (
              <span className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.2 rounded border border-blue-200 dark:border-blue-900/60 truncate max-w-[110px]">
                {job.kategori.nama_kategori}
              </span>
            )}
          </div>
        </div>
      )
    },
    {
      key: 'perusahaan',
      header: 'Perusahaan/UMKM',
      align: 'left',
      render: (job) => (
        <div className="flex items-center gap-2 min-w-0 max-w-[150px] xl:max-w-[190px]">
          <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-[11px] shrink-0 border border-slate-200 dark:border-slate-700">
            {job.perusahaan?.nama_perusahaan ? job.perusahaan.nama_perusahaan.slice(0, 2).toUpperCase() : <Building2 size={13} />}
          </div>
          <div className="min-w-0">
            <span className="font-bold text-slate-800 dark:text-slate-200 text-xs block truncate" title={job.perusahaan?.nama_perusahaan}>
              {job.perusahaan?.nama_perusahaan || '-'}
            </span>
            {job.perusahaan?.kota && (
              <span className="text-[10px] text-slate-400 block truncate">
                {job.perusahaan.kota}
              </span>
            )}
          </div>
        </div>
      )
    },
    {
      key: 'lokasi_tipe',
      header: 'Lokasi & Tipe',
      align: 'left',
      render: (job) => (
        <div className="flex flex-col gap-1">
          <span className="text-slate-700 dark:text-slate-300 text-xs font-medium flex items-center gap-1">
            <MapPin size={12} className="text-rose-500 shrink-0" />
            <span className="truncate">{job.kota || 'Indonesia'}</span>
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded text-[10px] font-bold uppercase border border-slate-200 dark:border-slate-700">
              {job.tipe_pekerjaan}
            </span>
            {job.lokasi_kerja && (
              <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-[#1A4B9F] dark:text-blue-300 rounded text-[10px] font-semibold uppercase border border-blue-200 dark:border-blue-900/60">
                {job.lokasi_kerja}
              </span>
            )}
          </div>
        </div>
      )
    },
    {
      key: 'gaji_kuota',
      header: 'Gaji & Kuota',
      align: 'left',
      render: (job) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
            {formatSalary(job.gaji_min, job.gaji_max, job.tampilkan_gaji)}
          </span>
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <Users size={11} className="text-slate-400" />
            {job.openings_count ? `${job.openings_count} Kuota` : '1 Kuota'}
          </span>
        </div>
      )
    },
    {
      key: 'created_at',
      header: 'Tanggal Terbit',
      align: 'left',
      render: (job) => {
        if (!job.created_at) {
          return <span className="text-slate-400 text-xs">-</span>;
        }
        const parsed = new Date(job.created_at);
        if (Number.isNaN(parsed.getTime())) {
          return <span className="text-slate-400 text-xs">-</span>;
        }
        return (
          <span className="text-slate-600 dark:text-slate-300 text-xs font-medium whitespace-nowrap">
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
      render: (job) => {
        const isActive = job.status === 'active' || job.status === 'published';
        return isActive ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full text-xs font-bold border border-emerald-200 dark:border-emerald-800/60">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Aktif
          </span>
        ) : job.status === 'closed' ? (
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full text-xs font-bold border border-slate-200 dark:border-slate-700">
            <XCircle size={13} className="text-slate-400" />
            Ditutup
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-full text-xs font-bold border border-amber-200 dark:border-amber-800">
            <Clock size={13} className="text-amber-500" />
            {job.status}
          </span>
        );
      }
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      className: 'w-20 text-right',
      headerClassName: 'w-20 text-right',
      render: (job) => {
        const isActive = job.status === 'active' || job.status === 'published';
        return (
          <div className="flex items-center justify-end gap-1.5">
            {/* View Detail Admin */}
            <Link
              href={`/admin/jobs/${job.id}`}
              title="Lihat Detail Lowongan"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-black dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700"
            >
              <Eye size={15} />
            </Link>

            {/* Toggle Status */}
            <button
              onClick={() => openConfirmDialog(job)}
              title={isActive ? 'Tutup / Takedown Lowongan' : 'Aktifkan Kembali Lowongan'}
              className={`p-1.5 rounded-lg transition-colors border cursor-pointer ${
                isActive
                  ? 'bg-slate-100 dark:bg-slate-800 text-black dark:text-white hover:bg-rose-100 dark:hover:bg-rose-950/50 hover:text-rose-600 border-slate-200 dark:border-slate-700'
                  : 'bg-slate-100 dark:bg-slate-800 text-black dark:text-white hover:bg-emerald-100 dark:hover:bg-emerald-950/50 hover:text-emerald-600 border-slate-200 dark:border-slate-700'
              }`}
            >
              {isActive ? <Ban size={15} /> : <CheckCircle2 size={15} />}
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-5 font-sans antialiased">
      {/* Top Header Row: Title & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Manajemen Lowongan
            </h1>
            {!isLoading && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                {filteredJobs.length} Lowongan
              </span>
            )}
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mt-1">
            Pantau publikasi lowongan kerja, moderasi status, dan periksa kesesuaian data Perusahaan/UMKM.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => loadJobs(activeSearch, filterStatus)}
            disabled={isLoading}
            title="Muat Ulang Data"
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer shadow-2xs"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Metric Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Stat 1: Total */}
        <button
          type="button"
          onClick={() => {
            setFilterStatus('');
            updateUrlParams({ status: '' });
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer bg-white dark:bg-slate-900 shadow-2xs ${
            filterStatus === ''
              ? 'border-slate-900/20 dark:border-slate-600 ring-1 ring-slate-900/10 dark:ring-slate-700'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Lowongan
            </span>
            <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
              <Briefcase size={15} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {isLoading ? '...' : metrics.total.toLocaleString('id-ID')}
          </div>
        </button>

        {/* Stat 2: Aktif */}
        <button
          type="button"
          onClick={() => {
            const next = filterStatus === 'active' ? '' : 'active';
            setFilterStatus(next);
            updateUrlParams({ status: next });
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer bg-white dark:bg-slate-900 shadow-2xs ${
            filterStatus === 'active'
              ? 'border-emerald-300 dark:border-emerald-700 ring-1 ring-emerald-500/20'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Lowongan Aktif
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 size={15} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {isLoading ? '...' : metrics.active.toLocaleString('id-ID')}
          </div>
        </button>

        {/* Stat 3: Ditutup / Draft */}
        <button
          type="button"
          onClick={() => {
            const next = filterStatus === 'closed' ? '' : 'closed';
            setFilterStatus(next);
            updateUrlParams({ status: next });
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer bg-white dark:bg-slate-900 shadow-2xs ${
            filterStatus === 'closed'
              ? 'border-amber-300 dark:border-amber-700 ring-1 ring-amber-500/20'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Ditutup / Draft
            </span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock size={15} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {isLoading ? '...' : metrics.closed.toLocaleString('id-ID')}
          </div>
        </button>

        {/* Stat 4: Perusahaan/UMKM */}
        <div className="text-left p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Perusahaan / UMKM Aktif
            </span>
            <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#1A4B9F] dark:text-blue-400 flex items-center justify-center shrink-0">
              <Building2 size={15} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {isLoading ? '...' : metrics.uniqueCompanies.toLocaleString('id-ID')}
          </div>
        </div>
      </div>

      {/* Filter Card Container: Filter Controls (Left) & Search (Right) */}
      <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
          {/* Left Group: Filter Status -> Filter Tipe -> Filter Periode (1 Kotak) */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* 1. Filter Status */}
            <div className="relative shrink-0">
              <CheckCircle2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none" />
              <select
                value={filterStatus}
                onChange={(e) => {
                  const val = e.target.value;
                  setFilterStatus(val);
                  updateUrlParams({ status: val });
                }}
                aria-label="Filter Status"
                className="pl-8 pr-8 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-400 appearance-none font-semibold shadow-2xs cursor-pointer"
              >
                <option value="">Semua Status</option>
                <option value="active">Aktif</option>
                <option value="closed">Ditutup</option>
                <option value="draft">Draft</option>
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* 2. Filter Tipe Pekerjaan */}
            <div className="relative shrink-0">
              <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none" />
              <select
                value={filterType}
                onChange={(e) => {
                  const val = e.target.value;
                  setFilterType(val);
                  setCurrentPage(1);
                  updateUrlParams({ type: val });
                }}
                aria-label="Filter Tipe Pekerjaan"
                className="pl-8 pr-8 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-400 appearance-none font-semibold shadow-2xs cursor-pointer"
              >
                <option value="">Semua Tipe</option>
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
                <option value="Part-time">Part-time</option>
                <option value="Freelance">Freelance</option>
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* 3. Filter Periode (1 Kotak: Tahun, Bulan, Tanggal) */}
            <div className="relative shrink-0" ref={periodDropdownRef}>
              <button
                type="button"
                onClick={() => setIsPeriodOpen((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold shadow-2xs transition-colors cursor-pointer ${
                  isDateFiltered
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Calendar size={14} className={isDateFiltered ? 'text-blue-600 dark:text-blue-400 shrink-0' : 'text-slate-500 dark:text-slate-400 shrink-0'} />
                <span>{periodButtonLabel}</span>
                <ChevronDown size={13} className={`transition-transform duration-150 ${isPeriodOpen ? 'rotate-180' : ''}`} />
              </button>

              {isPeriodOpen && (
                <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-4 z-30 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <Calendar size={13} className="text-blue-600 dark:text-blue-400" />
                      Filter Periode Posting
                    </span>
                    {isDateFiltered && (
                      <button
                        type="button"
                        onClick={handleClearDateFilter}
                        className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Tahun
                      </label>
                      <select
                        value={filterYear}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFilterYear(val);
                          setFilterDate('');
                          setCurrentPage(1);
                          updateUrlParams({ year: val, date: '' });
                        }}
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium cursor-pointer"
                      >
                        {yearOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Bulan
                      </label>
                      <select
                        value={filterMonth}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFilterMonth(val);
                          setFilterDate('');
                          setCurrentPage(1);
                          updateUrlParams({ month: val, date: '' });
                        }}
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium cursor-pointer"
                      >
                        {MONTH_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Atau Pilih Tanggal Spesifik
                    </label>
                    <input
                      type="date"
                      value={filterDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFilterDate(val);
                        setFilterYear('all');
                        setFilterMonth('all');
                        setCurrentPage(1);
                        updateUrlParams({ date: val, year: 'all', month: 'all' });
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium cursor-pointer"
                    />
                  </div>

                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsPeriodOpen(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold hover:bg-black dark:hover:bg-slate-600 transition-colors cursor-pointer"
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              )}
            </div>

            {isDateFiltered && (
              <button
                type="button"
                onClick={handleClearDateFilter}
                className="p-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors shrink-0 cursor-pointer"
                title="Reset Filter Periode"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Right Group: Search Input */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 w-full lg:w-auto lg:min-w-[300px] xl:min-w-[360px] lg:ml-auto">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari posisi, perusahaan, kota..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-400 text-slate-800 dark:text-slate-200 shadow-2xs font-medium"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setActiveSearch('');
                    setCurrentPage(1);
                    updateUrlParams({ search: '' });
                    loadJobs('', filterStatus);
                  }}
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

      {/* Active Filter Notification Banner */}
      {(activeSearch || filterStatus || filterType || filterYear !== 'all' || filterMonth !== 'all' || filterDate) && (
        <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-300">
          <div className="flex items-center gap-2 flex-wrap">
            <Search size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />
            <span>
              Menampilkan filter:&nbsp;
              {activeSearch && <span>Pencarian: &ldquo;<strong>{activeSearch}</strong>&rdquo;&nbsp;</span>}
              {filterStatus && <span>• Status: <strong>{filterStatus}</strong>&nbsp;</span>}
              {filterType && <span>• Tipe: <strong>{filterType}</strong>&nbsp;</span>}
              {filterDate ? (
                <span>• Tanggal: <strong>{filterDate}</strong>&nbsp;</span>
              ) : (
                <>
                  {filterMonth !== 'all' && <span>• Bulan: <strong>{MONTH_OPTIONS.find(m => m.value === filterMonth)?.label}</strong>&nbsp;</span>}
                  {filterYear !== 'all' && <span>• Tahun: <strong>{filterYear}</strong>&nbsp;</span>}
                </>
              )}
              ({filteredJobs.length} lowongan ditemukan)
            </span>
          </div>
          <button
            onClick={handleClearSearch}
            className="text-xs text-blue-700 dark:text-blue-400 hover:underline font-bold inline-flex items-center gap-1 shrink-0 ml-3 cursor-pointer"
          >
            <X size={13} /> Reset Filter
          </button>
        </div>
      )}

      {/* Standardized Reusable DataTable Component with 10 Rows Pagination */}
      <DataTable<JobItem>
        data={filteredJobs}
        columns={tableColumns}
        keyExtractor={(item) => item.id}
        isLoading={isLoading}
        pageSize={10}
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        compact
        emptyTitle={activeSearch ? 'Tidak Ada Lowongan Ditemukan' : 'Belum Ada Lowongan Pekerjaan'}
        emptyDescription={
          activeSearch
            ? `Tidak ada data lowongan yang cocok dengan kata kunci "${activeSearch}".`
            : 'Belum ada data lowongan pekerjaan yang terdaftar untuk kriteria filter ini.'
        }
      />

      {/* Modal Konfirmasi Moderasi Status Lowongan */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        onClose={() => {
          if (!isUpdatingStatus) {
            setConfirmDialog({ isOpen: false, jobId: '', jobTitle: '', currentStatus: '' });
          }
        }}
        onConfirm={handleUpdateStatus}
        variant={confirmDialog.currentStatus === 'active' ? 'danger' : 'primary'}
        isLoading={isUpdatingStatus}
        icon={<AlertTriangle className="w-6 h-6" />}
        title="Konfirmasi Status Lowongan"
        confirmLabel={
          confirmDialog.currentStatus === 'active' ? 'Ya, Tutup Lowongan' : 'Ya, Aktifkan Lowongan'
        }
        cancelLabel="Batal"
        description={
          <span>
            Yakin ingin{' '}
            {confirmDialog.currentStatus === 'active' ? (
              <strong className="text-rose-600 dark:text-rose-400">menutup publikasi</strong>
            ) : (
              <strong className="text-emerald-600 dark:text-emerald-400">mengaktifkan kembali</strong>
            )}{' '}
            lowongan <strong className="text-slate-900 dark:text-white">&ldquo;{confirmDialog.jobTitle}&rdquo;</strong>?
            {confirmDialog.currentStatus === 'active' && (
              <span className="block mt-1.5 text-slate-500 dark:text-slate-400 text-xs">
                Lowongan yang ditutup tidak dapat dilamar oleh pelamar di platform.
              </span>
            )}
          </span>
        }
      />
    </div>
  );
}

export default function AdminJobsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[400px] flex items-center justify-center">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <RefreshCw size={16} className="animate-spin text-blue-600" />
            <span>Memuat manajemen lowongan...</span>
          </div>
        </div>
      }
    >
      <AdminJobsContent />
    </Suspense>
  );
}
