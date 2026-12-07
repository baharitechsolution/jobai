'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from '@/hooks/useTranslation';
import {
  ArrowLeft, Briefcase, Building2, MapPin, Clock, DollarSign,
  Sparkles, Sliders, FileText, Plus, Trash2, CheckCircle2,
  Calendar, Users, HelpCircle, Save, Send, Layers, Check, Globe, X, Video
} from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import { fetchAuth } from '@/lib/api/auth';
import { getApiUrl } from '@/lib/api';

function CreateJobForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');
  const token = useAppStore(state => state.token);

  // Form State
  const [jobTitle, setJobTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [categories, setCategories] = useState<{ id: string, nama_kategori: string }[]>([]);
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [workMode, setWorkMode] = useState('hybrid');
  const [location, setLocation] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('Entry Level');
  const [pendidikanMin, setPendidikanMin] = useState('');

  // Job Description & AI Keywords
  const [summary, setSummary] = useState('');

  // Dynamic Lists
  const [responsibilities, setResponsibilities] = useState<string[]>([]);
  const [newResp, setNewResp] = useState('');

  const [requirements, setRequirements] = useState<string[]>([]);
  const [newReq, setNewReq] = useState('');

  const [aiKeywords, setAiKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState('');

  // AI Configuration
  const [threshold, setThreshold] = useState<number>(60);
  const [videoQuestions, setVideoQuestions] = useState<string[]>([]);
  const [newQuestion, setNewQuestion] = useState('');

  // Compensation & Benefits
  const [currency, setCurrency] = useState('IDR');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [showSalaryPublic, setShowSalaryPublic] = useState(false);
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>([]);

  // Timelines & Publishing
  const [deadline, setDeadline] = useState('');
  const [openingsCount, setOpeningsCount] = useState(1);
  const [visibility, setVisibility] = useState('Public');

  // Submit State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  // Formatter
  const formatNumberWithDots = (val: string) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) return '';
    return new Intl.NumberFormat('id-ID').format(Number(clean));
  };

  // Add Item Handlers
  const handleAddResponsibility = () => {
    if (!newResp.trim()) return;
    if (newResp.trim().length < 20) {
      setValidationErrors(prev => ({...prev, responsibilities: `Poin tanggung jawab minimal 20 karakter agar terbaca jelas oleh AI (saat ini ${newResp.trim().length} karakter).`}));
      return;
    }
    setResponsibilities([...responsibilities, newResp.trim()]);
    setNewResp('');
    setValidationErrors(prev => ({...prev, responsibilities: ''}));
  };

  const handleRemoveResponsibility = (index: number) => {
    setResponsibilities(responsibilities.filter((_, i) => i !== index));
  };

  const handleAddRequirement = () => {
    if (!newReq.trim()) return;
    if (newReq.trim().length < 20) {
      setValidationErrors(prev => ({...prev, requirements: `Poin kualifikasi minimal 20 karakter agar terbaca jelas oleh AI (saat ini ${newReq.trim().length} karakter).`}));
      return;
    }
    setRequirements([...requirements, newReq.trim()]);
    setNewReq('');
    setValidationErrors(prev => ({...prev, requirements: ''}));
  };

  const handleRemoveRequirement = (index: number) => {
    setRequirements(requirements.filter((_, i) => i !== index));
  };

  const addKeywordValue = () => {
    const trimmed = keywordInput.trim();
    if (!trimmed) return;
    if (!aiKeywords.includes(trimmed)) {
      setAiKeywords([...aiKeywords, trimmed]);
    }
    setKeywordInput('');
    setValidationErrors(prev => ({ ...prev, aiKeywords: '' }));
  };

  const handleAddKeyword = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addKeywordValue();
    }
  };

  const handleRemoveKeyword = (tag: string) => {
    setAiKeywords(aiKeywords.filter(t => t !== tag));
  };

  const handleAddQuestion = () => {
    if (!newQuestion.trim()) return;
    if (newQuestion.trim().length < 15) {
      setValidationErrors(prev => ({...prev, videoQuestions: `Pertanyaan wawancara minimal 15 karakter agar pertanyaan jelas dijawab (saat ini ${newQuestion.trim().length} karakter).`}));
      return;
    }
    if (videoQuestions.length >= 5) return;
    setVideoQuestions([...videoQuestions, newQuestion.trim()]);
    setNewQuestion('');
    setValidationErrors(prev => ({...prev, videoQuestions: ''}));
  };

  const handleRemoveQuestion = (index: number) => {
    setVideoQuestions(videoQuestions.filter((_, i) => i !== index));
  };

  const toggleBenefit = (benefit: string) => {
    if (selectedBenefits.includes(benefit)) {
      setSelectedBenefits(selectedBenefits.filter(b => b !== benefit));
    } else {
      setSelectedBenefits([...selectedBenefits, benefit]);
    }
  };

  const parseJsonArray = (json: string | null): string[] => {
    if (!json) return [];
    try {
      const arr = JSON.parse(json);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  };

  useEffect(() => {
    // Fetch categories
    const fetchCategories = async () => {
      try {
        const res = await fetch(getApiUrl('/jobs/categories'));
        if (res.ok) {
          const data = await res.json();
          setCategories(data);
          if (!editId && data.length > 0) {
            setCategoryId(data[0].id);
          }
        }
      } catch (err) {
        console.error("Gagal memuat kategori", err);
      }
    };
    fetchCategories();
  }, [editId]);

  // Load existing job data for edit mode
  useEffect(() => {
    if (!editId) return;
    const loadJob = async () => {
      setIsLoadingEdit(true);
      try {
        const res = await fetchAuth(`/api/jobs/${editId}`);
        if (!res.ok) return;
        const job = await res.json();

        setJobTitle(job.judul_posisi || '');
        setCategoryId(job.kategori_id || '');
        setEmploymentType(job.tipe_pekerjaan || 'Full-time');
        setWorkMode(job.lokasi_kerja || 'Hybrid');
        setLocation(job.kota || '');
        setExperienceLevel(job.experience_level || 'Entry Level');
        setPendidikanMin(job.pendidikan_min || '');
        setSummary(job.deskripsi_pekerjaan || '');
        setResponsibilities(parseJsonArray(job.tanggung_jawab));
        setRequirements(parseJsonArray(job.kualifikasi));
        setAiKeywords(parseJsonArray(job.ai_keywords_json));
        setThreshold(job.cv_threshold || 60);
        setVideoQuestions(parseJsonArray(job.video_questions_json));
        setSalaryMin(job.gaji_min ? formatNumberWithDots(String(job.gaji_min)) : '');
        setSalaryMax(job.gaji_max ? formatNumberWithDots(String(job.gaji_max)) : '');
        setShowSalaryPublic(job.tampilkan_gaji || false);
        setSelectedBenefits(parseJsonArray(job.benefits_json));
        setDeadline(job.tanggal_tutup || '');
        setOpeningsCount(job.openings_count || 1);
        setVisibility(job.status === 'draft' ? 'Draft' : 'Public');
      } catch (err) {
        console.error("Gagal memuat data lowongan untuk diedit", err);
      } finally {
        setIsLoadingEdit(false);
      }
    };
    loadJob();
  }, [editId]);

  const handlePublish = async (e?: React.FormEvent, forceStatus?: 'draft' | 'active') => {
    if (e) e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    // Validasi Kelengkapan Data
    const newErrors: Record<string, string> = {};
    if (!jobTitle.trim()) newErrors.jobTitle = 'Judul posisi wajib diisi';
    if (!categoryId) newErrors.categoryId = 'Kategori wajib dipilih';
    if (categoryId === 'other' && !customCategoryName.trim()) newErrors.customCategoryName = 'Kategori baru wajib diisi';
    if (!employmentType) newErrors.employmentType = 'Tipe pekerjaan wajib dipilih';
    if (!workMode) newErrors.workMode = 'Sistem kerja wajib dipilih';
    if (!location.trim()) newErrors.location = 'Lokasi wajib diisi';
    if (!experienceLevel) newErrors.experienceLevel = 'Pengalaman wajib dipilih';
    if (!summary.trim()) {
      newErrors.summary = 'Deskripsi pekerjaan wajib diisi';
    } else if (summary.trim().length < 150) {
      newErrors.summary = `Deskripsi pekerjaan minimal 150 karakter agar AI dapat membaca dan menganalisis kualifikasi secara optimal (saat ini ${summary.trim().length} karakter).`;
    }
    if (responsibilities.length === 0) {
      newErrors.responsibilities = 'Minimal 1 butir tanggung jawab wajib ditambahkan';
    } else if (responsibilities.some(r => r.trim().length < 20)) {
      newErrors.responsibilities = 'Setiap butir tanggung jawab minimal 20 karakter agar terbaca jelas oleh AI';
    }

    if (requirements.length === 0) {
      newErrors.requirements = 'Minimal 1 kualifikasi wajib ditambahkan';
    } else if (requirements.some(r => r.trim().length < 20)) {
      newErrors.requirements = 'Setiap butir kualifikasi minimal 20 karakter agar terbaca jelas oleh AI';
    }

    if (aiKeywords.length === 0) newErrors.aiKeywords = 'Minimal 1 kata kunci AI wajib ditambahkan';

    if (videoQuestions.length < 3) {
      newErrors.videoQuestions = `Minimal 3 pertanyaan wawancara wajib ditambahkan agar evaluasi AI akurat (saat ini ${videoQuestions.length} pertanyaan)`;
    } else if (videoQuestions.some(q => q.trim().length < 15)) {
      newErrors.videoQuestions = 'Setiap pertanyaan wawancara minimal 15 karakter agar pertanyaan jelas dijawab';
    }
    if (!salaryMin) newErrors.salaryMin = 'Gaji minimum wajib diisi';
    if (!salaryMax) newErrors.salaryMax = 'Gaji maksimum wajib diisi';
    if (!deadline) newErrors.deadline = 'Batas lamaran wajib diisi';
    if (openingsCount < 1) newErrors.openingsCount = 'Kuota tidak valid';

    if (Object.keys(newErrors).length > 0) {
      setValidationErrors(newErrors);
      setErrorMsg('Harap perbaiki kolom yang ditandai merah (yang belum terisi) sebelum menyimpan.');
      setIsSubmitting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setValidationErrors({});

    let finalCategoryId = categoryId;

    if (categoryId === 'other') {
      if (!customCategoryName.trim()) {
        setErrorMsg('Silakan masukkan nama kategori pekerjaan baru.');
        setIsSubmitting(false);
        return;
      }
      try {
        const catRes = await fetchAuth('/api/jobs/categories', {
          method: 'POST',
          body: JSON.stringify({ nama_kategori: customCategoryName.trim() })
        });
        if (catRes.ok) {
          const newCat = await catRes.json();
          finalCategoryId = newCat.id;
          setCategories(prev => [...prev, newCat]);
          setCategoryId(newCat.id);
        } else {
          const catErr = await catRes.json();
          setErrorMsg(catErr.detail || 'Gagal menambahkan kategori baru.');
          setIsSubmitting(false);
          return;
        }
      } catch (err) {
        setErrorMsg('Terjadi kesalahan saat menambahkan kategori baru.');
        setIsSubmitting(false);
        return;
      }
    }

    const isDraft = forceStatus === 'draft' || visibility === 'Draft' || visibility === 'Internal';

    const payload = {
      judul_posisi: jobTitle,
      deskripsi_pekerjaan: summary,
      kategori_id: finalCategoryId,
      kualifikasi: JSON.stringify(requirements),
      tanggung_jawab: JSON.stringify(responsibilities),
      tipe_pekerjaan: employmentType,
      lokasi_kerja: workMode,
      kota: location,
      gaji_min: salaryMin ? parseFloat(salaryMin.replace(/\D/g, "")) : null,
      gaji_max: salaryMax ? parseFloat(salaryMax.replace(/\D/g, "")) : null,
      tampilkan_gaji: showSalaryPublic,
      pengalaman_min_tahun: parseInt(experienceLevel) || 0, // Simplified for now
      cv_threshold: threshold,
      interview_threshold: threshold, // Using same threshold for now
      tanggal_buka: new Date().toISOString().split('T')[0],
      tanggal_tutup: deadline,
      department: "Umum", // Or remove entirely if using category_id
      experience_level: experienceLevel,
      pendidikan_min: pendidikanMin,
      benefits_json: JSON.stringify(selectedBenefits),
      ai_keywords_json: JSON.stringify(aiKeywords),
      video_questions_json: JSON.stringify(videoQuestions),
      openings_count: openingsCount,
      status: isDraft ? 'draft' : 'active'
    };

    try {
      const endpoint = editId
        ? `/api/jobs/${editId}`
        : '/api/jobs';
      const method = editId ? 'PUT' : 'POST';

      const res = await fetchAuth(endpoint, {
        method,
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setShowSuccessModal(true);
      } else {
        const errData = await res.json().catch(() => ({}));
        let errMsg = 'Terjadi kesalahan saat menyimpan lowongan';
        if (typeof errData.detail === 'string') {
          errMsg = errData.detail;
        } else if (Array.isArray(errData.detail)) {
          errMsg = errData.detail.map((e: any) => e.msg || JSON.stringify(e)).join(', ');
        } else if (errData.message) {
          errMsg = errData.message;
        }
        setErrorMsg(`Gagal menyimpan loker: ${errMsg}`);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message === 'Failed to fetch'
        ? "Tidak dapat terhubung ke server. Periksa koneksi jaringan Anda."
        : (err.message || "Terjadi kesalahan jaringan saat menyimpan data."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessModal(false);
    router.push('/jobs');
  };

  return (
    <div className="max-w-5xl mx-auto pb-24 animate-in fade-in duration-300">

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-3"
          >
            <ArrowLeft size={14} />
            {t.jobs.backToPrevious}
          </button>
          <h1 className="text-2xl font-bold text-foreground mb-1">
            {editId ? 'Edit Lowongan' : t.jobs.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {editId ? 'Perbarui informasi lowongan Anda.' : t.jobs.subtitle}
          </p>
        </div>
      </div>

      <form onSubmit={handlePublish} className="space-y-8">

        {/* ==================== SECTION 1: BASIC INFO ==================== */}
        <div className="bg-card p-6 sm:p-8 rounded-xl border border-border shadow-sm space-y-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-4">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 flex items-center justify-center font-bold shrink-0 border border-slate-200 dark:border-slate-700">
              <Briefcase size={18} />
            </div>
            <h2 className="text-lg font-bold text-foreground">{t.jobs.basicInfo}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Job Title */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-foreground mb-2">
                {t.jobs.jobTitle} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => { setJobTitle(e.target.value); setValidationErrors(prev => ({...prev, jobTitle: ''})); }}
                placeholder={t.jobs.jobTitlePlaceholder}
                className={`w-full px-4 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none focus:ring-1 transition-all ${validationErrors.jobTitle ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500' : 'border-border focus:border-primary focus:ring-primary'}`}
              />
              {validationErrors.jobTitle && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.jobTitle}</p>}
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                Kategori Pekerjaan <span className="text-rose-500">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setValidationErrors(prev => ({...prev, categoryId: ''}));
                  if (e.target.value !== 'other') {
                    setCustomCategoryName('');
                    setValidationErrors(prev => ({...prev, customCategoryName: ''}));
                  }
                }}
                className={`w-full px-4 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none transition-all font-medium cursor-pointer ${validationErrors.categoryId ? 'border-rose-500 focus:border-rose-500' : 'border-border focus:border-primary'}`}
              >
                <option value="" disabled>-- Pilih Kategori --</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.nama_kategori}</option>
                ))}
                <option value="other" className="font-bold text-primary">+ Lainnya (Tambah Kategori Baru...)</option>
              </select>
              {validationErrors.categoryId && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.categoryId}</p>}

              {categoryId === 'other' && (
                <div className="mt-3 p-3.5 bg-muted/30 border border-border rounded-xl space-y-2 animate-in fade-in duration-200">
                  <label className="block text-xs font-bold text-foreground">
                    Ketik Nama Kategori Pekerjaan Baru <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={customCategoryName}
                    onChange={(e) => { setCustomCategoryName(e.target.value); setValidationErrors(prev => ({...prev, customCategoryName: ''})); }}
                    placeholder="Contoh: Manajemen Proyek, Komunikasi Bisnis, Legal & Compliance..."
                    className={`w-full px-4 py-2.5 bg-background border rounded-lg text-sm font-medium text-foreground outline-none focus:ring-1 transition-all ${validationErrors.customCategoryName ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500' : 'border-border focus:border-primary focus:ring-primary'}`}
                  />
                  {validationErrors.customCategoryName && <p className="text-rose-500 text-[10px] mt-1 font-medium">{validationErrors.customCategoryName}</p>}
                </div>
              )}
            </div>

            {/* Employment Type */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                {t.jobs.employmentType} <span className="text-rose-500">*</span>
              </label>
              <select
                value={employmentType}
                onChange={(e) => { setEmploymentType(e.target.value); setValidationErrors(prev => ({...prev, employmentType: ''})); }}
                className={`w-full px-4 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none transition-all ${validationErrors.employmentType ? 'border-rose-500 focus:border-rose-500' : 'border-border focus:border-primary'}`}
              >
                <option value="Full-time">Full-time (Tetap)</option>
                <option value="Contract">Contract (Kontrak)</option>
                <option value="Part-time">Part-time (Paruh Waktu)</option>
                <option value="Internship">Internship (Magang)</option>
                <option value="Freelance">Freelance</option>
              </select>
              {validationErrors.employmentType && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.employmentType}</p>}
            </div>

            {/* Work Mode & Location */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                {t.jobs.workLocation} <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={workMode}
                  onChange={(e) => { setWorkMode(e.target.value); setValidationErrors(prev => ({...prev, workMode: ''})); }}
                  className={`w-full sm:w-1/3 px-3 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none transition-all ${validationErrors.workMode ? 'border-rose-500 focus:border-rose-500' : 'border-border focus:border-primary'}`}
                >
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                  <option value="onsite">On-site</option>
                </select>
                <div className="w-full sm:w-2/3">
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => { setLocation(e.target.value); setValidationErrors(prev => ({...prev, location: ''})); }}
                    placeholder="Misal: Jakarta, Indonesia"
                    className={`w-full px-4 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none transition-all ${validationErrors.location ? 'border-rose-500 focus:border-rose-500' : 'border-border focus:border-primary'}`}
                  />
                </div>
              </div>
              {(validationErrors.workMode || validationErrors.location) && (
                <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.workMode || validationErrors.location}</p>
              )}
            </div>

            {/* Experience Level */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                {t.jobs.experienceLevel} <span className="text-rose-500">*</span>
              </label>
              <select
                value={experienceLevel}
                onChange={(e) => { setExperienceLevel(e.target.value); setValidationErrors(prev => ({...prev, experienceLevel: ''})); }}
                className={`w-full px-4 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none transition-all ${validationErrors.experienceLevel ? 'border-rose-500 focus:border-rose-500' : 'border-border focus:border-primary'}`}
              >
                <option value="Entry Level">Entry Level (0 - 1 Tahun)</option>
                <option value="Mid Level">Mid Level (2 - 4 Tahun)</option>
                <option value="Senior Level">Senior Level (5+ Tahun)</option>
                <option value="Lead / Manager">Lead / Manager (8+ Tahun)</option>
              </select>
              {validationErrors.experienceLevel && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.experienceLevel}</p>}
            </div>

            {/* Minimal Pendidikan */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                Minimal Pendidikan <span className="text-rose-500">*</span>
              </label>
              <select
                value={pendidikanMin}
                onChange={(e) => { setPendidikanMin(e.target.value); setValidationErrors(prev => ({...prev, pendidikanMin: ''})); }}
                className={`w-full px-4 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none transition-all ${validationErrors.pendidikanMin ? 'border-rose-500 focus:border-rose-500' : 'border-border focus:border-primary'}`}
              >
                <option value="" disabled>-- Pilih Pendidikan --</option>
                <option value="SMA/SMK">SMA / SMK Sederajat</option>
                <option value="D3">D3 (Diploma)</option>
                <option value="S1">S1 (Sarjana)</option>
                <option value="S2">S2 (Magister)</option>
                <option value="S3">S3 (Doktor)</option>
              </select>
              {validationErrors.pendidikanMin && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.pendidikanMin}</p>}
            </div>
          </div>
        </div>

        {/* ==================== SECTION 2: JOB DESCRIPTION & AI KEYWORDS ==================== */}
        <div className="bg-card p-6 sm:p-8 rounded-xl border border-border shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 flex items-center justify-center font-bold shrink-0 border border-slate-200 dark:border-slate-700">
                <FileText size={18} />
              </div>
              <h2 className="text-lg font-bold text-foreground">{t.jobs.roleDescription}</h2>
            </div>
          </div>

          {/* Role Summary */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold text-foreground">
                {t.jobs.roleSummary} <span className="text-rose-500">*</span>
              </label>
              <span className={`text-[11px] font-mono ${
                summary.trim().length >= 150 
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold' 
                  : 'text-amber-600 dark:text-amber-400'
              }`}>
                {summary.trim().length} / Min. 150 karakter
              </span>
            </div>
            <textarea
              rows={5}
              value={summary}
              onChange={(e) => { setSummary(e.target.value); setValidationErrors(prev => ({...prev, summary: ''})); }}
              placeholder="Jelaskan peran pekerjaan, ekspektasi tanggung jawab, latar belakang proyek, dan profil kandidat ideal secara mendalam (minimal 150 karakter agar algoritma AI dapat membaca dan menganalisis kecocokan CV pelamar secara akurat)..."
              className={`w-full p-4 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none focus:ring-1 transition-all resize-none ${
                validationErrors.summary 
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500' 
                  : summary.trim().length > 0 && summary.trim().length < 150
                  ? 'border-amber-400 focus:border-amber-500 focus:ring-amber-500'
                  : 'border-border focus:border-primary focus:ring-primary'
              }`}
            ></textarea>
            {validationErrors.summary ? (
              <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.summary}</p>
            ) : summary.trim().length > 0 && summary.trim().length < 150 ? (
              <p className="text-amber-600 dark:text-amber-400 text-[10px] mt-1.5 font-medium flex items-center gap-1">
                ⚠️ Tambahkan setidaknya {150 - summary.trim().length} karakter lagi agar mesin AI dapat menganalisis kesesuaian profil kandidat secara optimal.
              </p>
            ) : summary.trim().length >= 150 ? (
              <p className="text-emerald-600 dark:text-emerald-400 text-[10px] mt-1.5 font-medium flex items-center gap-1">
                ✓ Panjang deskripsi pekerjaan memadai untuk dibaca oleh model embedding & screening AI.
              </p>
            ) : (
              <p className="text-muted-foreground text-[10px] mt-1.5">
                💡 Minimal 150 karakter. Deskripsi yang jelas dan lengkap sangat penting agar sistem AI dapat mengekstrak konteks pekerjaan dan menyaring CV secara komprehensif.
              </p>
            )}
          </div>

          {/* Key Responsibilities */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold text-foreground">
                {t.jobs.keyResponsibilities} <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-muted-foreground font-mono">
                {responsibilities.length} Poin (Min. 20 karakter/poin)
              </span>
            </div>
            <ul className="space-y-2 mb-3">
              {responsibilities.map((resp, i) => (
                <li key={i} className="flex items-center justify-between p-3 bg-muted/30 border border-border rounded-lg text-xs text-foreground">
                  <span className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>
                    {resp}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveResponsibility(i)}
                    className="text-muted-foreground hover:text-rose-500 transition-colors p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={newResp}
                  onChange={(e) => { setNewResp(e.target.value); if (validationErrors.responsibilities) setValidationErrors(prev => ({...prev, responsibilities: ''})); }}
                  placeholder="Misal: Mengelola operasional harian dan koordinasi tim kerja (min. 20 karakter)"
                  className={`w-full px-4 py-2 bg-muted/30 border rounded-lg text-xs text-foreground focus:outline-none transition-all ${
                    newResp.trim().length > 0 && newResp.trim().length < 20
                      ? 'border-amber-400 focus:border-amber-500'
                      : 'border-border focus:border-primary'
                  }`}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddResponsibility())}
                />
                {newResp.trim().length > 0 && (
                  <span className={`absolute right-3 top-2.5 text-[10px] font-mono ${newResp.trim().length >= 20 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-amber-600 dark:text-amber-400'}`}>
                    {newResp.trim().length}/20
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleAddResponsibility()}
                className="px-3 py-2 bg-muted hover:bg-muted/80 text-foreground text-xs font-medium rounded-lg transition-colors flex items-center gap-1 shrink-0"
              >
                <Plus size={14} />
                Tambah
              </button>
            </div>
            {validationErrors.responsibilities && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.responsibilities}</p>}
          </div>

          {/* Qualifications & Requirements */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold text-foreground">
                {t.jobs.requirements} <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-muted-foreground font-mono">
                {requirements.length} Poin (Min. 20 karakter/poin)
              </span>
            </div>
            <ul className="space-y-2 mb-3">
              {requirements.map((req, i) => (
                <li key={i} className="flex items-center justify-between p-3 bg-muted/30 border border-border rounded-lg text-xs text-foreground">
                  <span className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-500 shrink-0" />
                    {req}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveRequirement(i)}
                    className="text-muted-foreground hover:text-rose-500 transition-colors p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={newReq}
                  onChange={(e) => { setNewReq(e.target.value); if (validationErrors.requirements) setValidationErrors(prev => ({...prev, requirements: ''})); }}
                  placeholder="Misal: Minimal 3 tahun pengalaman di bidang pengembangan web (min. 20 karakter)"
                  className={`w-full px-4 py-2 bg-muted/30 border rounded-lg text-xs text-foreground focus:outline-none transition-all ${
                    newReq.trim().length > 0 && newReq.trim().length < 20
                      ? 'border-amber-400 focus:border-amber-500'
                      : 'border-border focus:border-primary'
                  }`}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddRequirement())}
                />
                {newReq.trim().length > 0 && (
                  <span className={`absolute right-3 top-2.5 text-[10px] font-mono ${newReq.trim().length >= 20 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-amber-600 dark:text-amber-400'}`}>
                    {newReq.trim().length}/20
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleAddRequirement()}
                className="px-3 py-2 bg-muted hover:bg-muted/80 text-foreground text-xs font-medium rounded-lg transition-colors flex items-center gap-1 shrink-0"
              >
                <Plus size={14} />
                Tambah
              </button>
            </div>
            {validationErrors.requirements && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.requirements}</p>}
          </div>

          {/* AI PO-FIT Keywords */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              {t.jobs.aiKeywords} <span className="text-rose-500">*</span>
            </label>
            <p className="text-[11px] text-muted-foreground mb-3">
              Keahlian ini akan ditambahkan sebagai bobot utama perhitungan AI saat membandingkan kecocokan dengan CV kandidat.
            </p>

            <div className="p-3 bg-muted/30 border border-border rounded-lg flex flex-wrap gap-2 items-center min-h-[52px]">
              {aiKeywords.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-md border border-primary/20">
                  #{tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveKeyword(tag)}
                    className="hover:text-rose-500 transition-colors ml-0.5"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                <input
                  type="text"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={(e) => { handleAddKeyword(e); setValidationErrors(prev => ({...prev, aiKeywords: ''})); }}
                  placeholder={t.jobs.aiKeywordsPlaceholder}
                  className="flex-1 min-w-0 bg-transparent text-xs text-foreground focus:outline-none py-1"
                />
                <button
                  type="button"
                  onClick={addKeywordValue}
                  disabled={!keywordInput.trim()}
                  className="px-3 py-1.5 bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground text-primary-foreground text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus size={14} />
                  <span>Tambah</span>
                </button>
              </div>
            </div>
            {validationErrors.aiKeywords && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.aiKeywords}</p>}
          </div>
        </div>

        {/* ==================== SECTION 3: AI SCREENING & EVALUATION RULES ==================== */}
        <div className="bg-card p-6 sm:p-8 rounded-xl border border-border shadow-sm space-y-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-4">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 flex items-center justify-center font-bold shrink-0 border border-slate-200 dark:border-slate-700">
              <Sliders size={18} />
            </div>
            <h2 className="text-lg font-bold text-foreground">{t.jobs.aiConfig}</h2>
          </div>

          {/* Threshold Slider */}
          <div className="p-5 bg-muted/20 border border-border rounded-xl space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <label className="text-xs font-bold text-foreground flex items-center gap-2">
                  {t.jobs.thresholdScore}
                  <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs font-bold rounded">
                    {threshold}% Standard
                  </span>
                </label>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {t.jobs.thresholdHelp}
                </p>
              </div>
              <span className="text-2xl font-bold text-foreground">
                {threshold}%
              </span>
            </div>

            <input
              type="range"
              min="50"
              max="95"
              step="5"
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
            />

            <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
              <span>30% (Longgar)</span>
              <span className="font-bold text-foreground">60% (Rekomendasi AI)</span>
              <span>80% (Ketat)</span>
            </div>
          </div>

          {/* Virtual Video Interview Questions */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Video size={16} className="text-foreground" />
                Pertanyaan Wawancara Video (Minimal 3 Pertanyaan) <span className="text-rose-500">*</span>
              </label>
              <span className={`text-xs font-mono ${
                videoQuestions.length >= 3 
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold' 
                  : 'text-amber-600 dark:text-amber-400 font-semibold'
              }`}>
                {videoQuestions.length} / 5 Pertanyaan {videoQuestions.length < 3 ? `(Kurang ${3 - videoQuestions.length})` : '(Memenuhi Syarat)'}
              </span>
            </div>

            <div className="space-y-3 mb-4">
              {videoQuestions.map((q, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-muted/30 border border-border rounded-lg text-xs">
                  <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                    Q{i + 1}
                  </span>
                  <p className="flex-1 font-medium text-foreground leading-relaxed">{q}</p>
                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(i)}
                    className="text-muted-foreground hover:text-rose-500 p-1 transition-colors shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            {videoQuestions.length < 5 && (
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={newQuestion}
                    onChange={(e) => { setNewQuestion(e.target.value); if (validationErrors.videoQuestions) setValidationErrors(prev => ({...prev, videoQuestions: ''})); }}
                    placeholder="Misal: Ceritakan pengalaman proyek terbesar yang pernah Anda kerjakan (min. 15 karakter)"
                    className={`w-full px-4 py-2 bg-muted/30 border rounded-lg text-xs text-foreground focus:outline-none transition-all ${
                      newQuestion.trim().length > 0 && newQuestion.trim().length < 15
                        ? 'border-amber-400 focus:border-amber-500'
                        : 'border-border focus:border-primary'
                    }`}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddQuestion())}
                  />
                  {newQuestion.trim().length > 0 && (
                    <span className={`absolute right-3 top-2.5 text-[10px] font-mono ${newQuestion.trim().length >= 15 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-amber-600 dark:text-amber-400'}`}>
                      {newQuestion.trim().length}/15
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleAddQuestion()}
                  className="px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 shrink-0"
                >
                  <Plus size={14} />
                  {t.jobs.addQuestion}
                </button>
              </div>
            )}
            {validationErrors.videoQuestions ? (
              <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.videoQuestions}</p>
            ) : (
              <p className="text-muted-foreground text-[10px] mt-1.5">
                💡 Minimal 3 pertanyaan (dan maks. 5). Setiap pertanyaan minimal 15 karakter untuk dievaluasi oleh sistem AI video screening.
              </p>
            )}
          </div>
        </div>

        {/* ==================== SECTION 4: COMPENSATION & BENEFITS ==================== */}
        <div className="bg-card p-6 sm:p-8 rounded-xl border border-border shadow-sm space-y-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-4">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 flex items-center justify-center font-bold shrink-0 border border-slate-200 dark:border-slate-700">
              <DollarSign size={18} />
            </div>
            <h2 className="text-lg font-bold text-foreground">{t.jobs.compensation}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Currency & Min Salary */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                {t.jobs.salaryMin} <span className="text-rose-500">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-24 px-3 py-2.5 bg-muted/30 border border-border rounded-lg text-sm text-foreground focus:outline-none focus:border-primary"
                >
                  <option value="IDR">IDR (Rp)</option>
                  <option value="USD">USD ($)</option>
                </select>
                <div className="flex-1">
                  <input
                    type="text"
                    value={salaryMin}
                    onChange={(e) => { setSalaryMin(formatNumberWithDots(e.target.value)); setValidationErrors(prev => ({...prev, salaryMin: ''})); }}
                    placeholder="Misal: 8.000.000"
                    className={`w-full px-4 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none focus:ring-1 transition-all ${validationErrors.salaryMin ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500' : 'border-border focus:border-primary focus:ring-primary'}`}
                  />
                </div>
              </div>
              {validationErrors.salaryMin && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.salaryMin}</p>}
            </div>

            {/* Max Salary */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                {t.jobs.salaryMax} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={salaryMax}
                onChange={(e) => { setSalaryMax(formatNumberWithDots(e.target.value)); setValidationErrors(prev => ({...prev, salaryMax: ''})); }}
                placeholder="Misal: 15.000.000"
                className={`w-full px-4 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none focus:ring-1 transition-all ${validationErrors.salaryMax ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500' : 'border-border focus:border-primary focus:ring-primary'}`}
              />
              {validationErrors.salaryMax && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.salaryMax}</p>}
            </div>

            <div className="md:col-span-2 flex items-center gap-2">
              <input
                type="checkbox"
                id="showSalary"
                checked={showSalaryPublic}
                onChange={(e) => setShowSalaryPublic(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary"
              />
              <label htmlFor="showSalary" className="text-xs text-foreground font-medium cursor-pointer">
                Tampilkan rentang gaji pada deskripsi publik di portal pelamar
              </label>
            </div>
          </div>

          {/* Benefits Checkboxes */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-3">
              {t.jobs.benefits}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {[
                'Asuransi Kesehatan Private',
                'BPJS Kesehatan & Ketenagakerjaan',
                'Jam Kerja Fleksibel',
                'Remote Work Allowance',
                'Tunjangan Belajar & Kursus',
                'Bonus Kinerja Tahunan',
                'Laptop & Equipment Office',
                'Stock Options / ESOP',
                'Voucher Makan & Transportasi'
              ].map((benefit) => {
                const isSelected = selectedBenefits.includes(benefit);
                return (
                  <button
                    key={benefit}
                    type="button"
                    onClick={() => toggleBenefit(benefit)}
                    className={`p-3 rounded-lg border text-left text-xs font-medium transition-all flex items-center justify-between ${isSelected
                        ? 'bg-primary/10 border-primary text-primary shadow-sm'
                        : 'bg-muted/20 border-border text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    <span>{benefit}</span>
                    {isSelected && <Check size={14} className="shrink-0 ml-1" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ==================== SECTION 5: TIMELINES & PUBLISHING ==================== */}
        <div className="bg-card p-6 sm:p-8 rounded-xl border border-border shadow-sm space-y-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-4">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 flex items-center justify-center font-bold shrink-0 border border-slate-200 dark:border-slate-700">
              <Calendar size={18} />
            </div>
            <h2 className="text-lg font-bold text-foreground">{t.jobs.timelines}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                {t.jobs.deadline} <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                min={today}
                value={deadline}
                onChange={(e) => { setDeadline(e.target.value); setValidationErrors(prev => ({...prev, deadline: ''})); }}
                className={`w-full px-4 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none focus:ring-1 transition-all ${validationErrors.deadline ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500' : 'border-border focus:border-primary focus:ring-primary'}`}
              />
              {validationErrors.deadline && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.deadline}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                {t.jobs.openingsCount} <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={openingsCount}
                onChange={(e) => { setOpeningsCount(Number(e.target.value)); setValidationErrors(prev => ({...prev, openingsCount: ''})); }}
                className={`w-full px-4 py-2.5 bg-muted/30 border rounded-lg text-sm text-foreground focus:outline-none focus:ring-1 transition-all ${validationErrors.openingsCount ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500' : 'border-border focus:border-primary focus:ring-primary'}`}
              />
              {validationErrors.openingsCount && <p className="text-rose-500 text-[10px] mt-1.5 font-medium">{validationErrors.openingsCount}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-2">
                Visibilitas Lowongan
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="w-full px-4 py-2.5 bg-muted/30 border border-border rounded-lg text-sm text-foreground focus:outline-none focus:border-primary"
              >
                <option value="Public">Publik</option>
                <option value="Draft">Draf</option>
              </select>
            </div>
          </div>
        </div>

        {/* Sticky Action Footer Bar */}
        <div className="fixed bottom-0 left-0 md:left-64 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border py-3 px-4 sm:px-6 md:px-8 shadow-xl transition-all">
          <div className="max-w-7xl mx-auto flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-3 sm:px-4 py-2 sm:py-2.5 border border-border hover:bg-muted text-foreground text-[11px] sm:text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Batal
            </button>

            <div className="flex items-center gap-2 sm:gap-3 flex-1 sm:flex-none justify-end">
              <button
                type="button"
                onClick={() => handlePublish(undefined, 'draft')}
                disabled={isSubmitting}
                className="px-3 sm:px-5 py-2 sm:py-2.5 border border-border hover:bg-muted text-foreground text-[11px] sm:text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 sm:gap-2 disabled:opacity-50 whitespace-nowrap"
              >
                <Save size={15} className="shrink-0" />
                <span>{t.jobs.saveDraft}</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-3.5 sm:px-6 py-2 sm:py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] sm:text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 sm:gap-2 shadow-md disabled:opacity-50 whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin shrink-0"></div>
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <Send size={15} className="shrink-0" />
                    <span>{t.jobs.publishJob}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

      </form>

      {/* Success Modal Overlay */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card text-card-foreground p-8 rounded-xl border border-border max-w-md w-full text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-2">
              <CheckCircle2 size={36} />
            </div>
            <h3 className="text-xl font-bold text-foreground">
              {visibility === 'Draft' || visibility === 'Internal' ? 'Draf Lowongan Berhasil Disimpan' : t.jobs.jobPublishedSuccess}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Lowongan <strong>{jobTitle}</strong> ({categories.find(c => c.id === categoryId)?.nama_kategori}) {visibility === 'Draft' || visibility === 'Internal' ? 'kini tersimpan sebagai draf dan dapat dipublikasikan kapan saja.' : `kini aktif dan siap menerima berkas pelamar dengan aturan seleksi AI (Threshold ${threshold}%).`}
            </p>
            <button
              onClick={handleSuccessClose}
              className="w-full py-3 bg-primary text-primary-foreground font-semibold rounded-lg text-xs hover:bg-primary/90 transition-colors mt-4"
            >
              Kembali Ke Jobs Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Error Modal Overlay */}
      {errorMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card text-card-foreground p-8 rounded-xl border border-border max-w-md w-full text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto mb-2">
              <X size={36} />
            </div>
            <h3 className="text-xl font-bold text-foreground">Gagal Menyimpan</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {errorMsg}
            </p>
            <button
              onClick={() => setErrorMsg(null)}
              className="w-full py-3 bg-rose-600 text-white font-semibold rounded-lg text-xs hover:bg-rose-700 transition-colors mt-4"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default function CreateJobPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-muted-foreground animate-pulse text-xs">Memuat data form...</div>}>
      <CreateJobForm />
    </Suspense>
  );
}

