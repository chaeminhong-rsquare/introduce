"use client";

import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

// motion 타입으로 인해 className 관련 타입 오류가 발생하는 환경이 있어 안전하게 any로 래핑
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const m: any = motion;

export default function Home() {
  const phrases = ["성능 개선", "접근성", "이것 저것", "취미가 개발", "자동화 좋아", "요것 저것"];
  const [text, setText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [loopNum, setLoopNum] = useState(0);
  // mounted 플래그: 클라이언트 마운트 이후에만 탭 UI를 렌더하여 SSR/CSR 불일치 방지
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  // 탭 상태: 'none'이면 탭 콘텐츠 없음
  // 초기값은 window.location.search에서 읽어 플리커를 줄임
  const initialTab = ((): 'none' | 'contact' | 'projects' | 'resume' => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('tab');
      if (p === 'contact' || p === 'projects' || p === 'resume') return p;
    }
    return 'none';
  })();
  const [tab, setTab] = useState<'none' | 'contact' | 'projects' | 'resume'>(initialTab);

  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const spString = searchParams ? searchParams.toString() : '';

  useEffect(() => {
    let mounted = true;
    const current = phrases[loopNum % phrases.length];
    const deltaBase = 120;
    const delta = isDeleting ? deltaBase / 2 : deltaBase;

    const ticker = setTimeout(() => {
      if (!mounted) return;
      if (isDeleting) {
        setText((prev) => current.substring(0, prev.length - 1));
      } else {
        setText((prev) => current.substring(0, prev.length + 1));
      }

      if (!isDeleting && text === current) {
        // pause before deleting
        setTimeout(() => setIsDeleting(true), 800);
      } else if (isDeleting && text === "") {
        setIsDeleting(false);
        setLoopNum((prev) => prev + 1);
      }
    }, delta);

    return () => {
      mounted = false;
      clearTimeout(ticker);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, isDeleting, loopNum]);

  // Framer Motion variants
  const container = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.12,
      },
    },
  };

  const itemUp = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.2, 0.9, 0.2, 1] } },
  };

  // 탭 토글 핸들러 (같은 탭 클릭 시 닫힘) — URL 쿼리도 동기화
  const toggleTab = (t: 'contact' | 'projects' | 'resume') => {
    // compute next tab synchronously (no side-effects inside state updater)
    const next = tab === t ? 'none' : t;
    setTab(next);

    // build new query preserving other params
    const params = new URLSearchParams(searchParams?.toString() || (typeof window !== 'undefined' ? window.location.search : ''));
    if (next === 'none') params.delete('tab');
    else params.set('tab', next);
    const q = params.toString();
    const url = q ? `${pathname}?${q}` : pathname;

    // avoid unnecessary router.replace if URL is unchanged
    try {
      const current = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '';
      if (current !== url) {
        router.replace(url);
      }
    } catch {
      if (typeof window !== 'undefined') {
        const current = window.location.pathname + window.location.search;
        if (current !== url) window.history.replaceState({}, '', url);
      }
    }
  };

  // searchParams가 외부에서 변경될 경우 탭 동기화 (예: 뒤로가기/직접 URL 변경)
  useEffect(() => {
    const p = searchParams?.get('tab');
    if (p === 'contact' || p === 'projects' || p === 'resume') {
      if (p !== tab) setTab(p);
    } else {
      if (tab !== 'none') setTab('none');
    }
  }, [spString, tab, searchParams]);

  const handleKeyToggle = (e: React.KeyboardEvent, t: 'contact' | 'projects' | 'resume') => {
    const key = e.key || e.code;
    if (key === 'Enter' || key === ' ' || key === 'Spacebar' || key === 'Space') {
      e.preventDefault();
      toggleTab(t);
    }
  };

  // 여러 개의 작은 뱃지(pill)로 표시할 항목들 (이모지 포함)
  // contactPills는 개인 정보(원래 의도)로 복원합니다.
  const contactPills = useMemo(() => ['🧠', 'MBTI', '🌿', '좋아하는', '동물', '🎶', 'INTJ', '🐈', '🟦', '고양이', '초록색', '🟩', '색깔', '파랑색', '🎨'], []);

  // Projects 카드 별 뱃지 배열
  const animePills = useMemo(() => ['🔥 진격의 거인', '👶 약속의 네버랜드', '⭐ 나의 히어로 아카데미아'], []);
  const gamePills = useMemo(() => ['🎮 롤', '🔷 롤토체스', '🕹️ 스팀 게임'], []);
  const sportsPills = useMemo(() => ['🥋', '주짓수 - 1년', '🧗', '클라이밍 - 1회...', '🏋️', '헬스 - 2년(?)', '풋살 - 30회', '⚽'], []);
  const artPills = useMemo(() => ['🖌️ 그림', '🎸 음악'], []);

  // 프로젝트 뱃지용 결정적 레이아웃 생성기 (각 그룹 인덱스 기반)
  const makeLayout = (arr: string[]) => {
    return arr.map((_, i) => {
      const seed = Math.sin((i + arr.length) * 12.9898) * 43758.5453;
      const r = seed - Math.floor(seed);
      const x = Math.round((r - 0.5) * 12);
      const y = Math.round((Math.sin(r * 6.283) - 0.5) * 8);
      const rot = Math.round((r - 0.5) * 12);
      const delay = (i % 4) * 0.08;
      const dur = 2.2 + (i % 2) * 0.4;
      return { x, y, rot, delay, dur };
    });
  };

  const animeLayout = useMemo(() => makeLayout(animePills), [animePills]);
  const gameLayout = useMemo(() => makeLayout(gamePills), [gamePills]);
  const sportsLayout = useMemo(() => makeLayout(sportsPills), [sportsPills]);
  const artLayout = useMemo(() => makeLayout(artPills), [artPills]);

  // contactPills를 3줄로 분할 (roughly equal chunks)
  // contactPills에 대한 결정적 레이아웃 (pillLayout)이 필요합니다 — contact 탭에서 사용됨
  const pillLayout = useMemo(() => makeLayout(contactPills), [contactPills]);
  const chunk = Math.ceil(contactPills.length / 3);
  const firstRow = contactPills.slice(0, chunk);
  const secondRow = contactPills.slice(chunk, chunk * 2);
  const thirdRow = contactPills.slice(chunk * 2);

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-white to-zinc-50 dark:from-black dark:to-zinc-900">
      {/* 배경 파티클 / 블롭들 (motion으로 부드럽게 움직이도록) */}
      <div className="absolute inset-0 -z-10">
        <m.svg
          className="absolute top-10 left-1/4 w-96 h-96 blob opacity-40"
          viewBox="0 0 200 200"
          xmlns="http://www.w3.org/2000/svg"
          animate={{ y: [0, -18, 0], rotate: [0, 6, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        >
          <path
            fill="#FF6B6B"
            d="M44.8,-62.7C56.8,-55.7,64.6,-43.8,68.7,-31.1C72.9,-18.4,73.5,-4.9,69.8,7.4C66.1,19.7,58.1,30.8,48,39.8C37.9,48.9,25.7,55.9,12.6,62C-0.6,68.1,-14.7,73.3,-26.9,69.8C-39.1,66.3,-49.3,54.1,-58.2,41.1C-67.1,28.1,-74.7,14.1,-75.9,-0.3C-77.2,-14.6,-72.1,-29.1,-62.5,-40.7C-52.8,-52.4,-38.6,-61.3,-23.2,-67.4C-7.8,-73.5,8.9,-76.8,23.5,-73.3C38.2,-69.8,51.8,-59.6,44.8,-62.7Z"
            transform="translate(100 100)"
          />
        </m.svg>

        <m.svg
          className="absolute bottom-0 right-1/4 w-96 h-96 blob opacity-30"
          viewBox="0 0 200 200"
          xmlns="http://www.w3.org/2000/svg"
          animate={{ y: [0, -28, 0], rotate: [0, -6, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        >
          <path
            fill="#4D9DE0"
            d="M43.6,-65.9C54.1,-60.4,59.9,-47.2,66.4,-34.6C72.9,-21.9,80.1,-9.9,80.3,3.1C80.5,16.2,73.8,32.4,63,43.7C52.2,55.1,37.4,61.6,22.3,67.2C7.3,72.8,-7.9,77.3,-22.8,74.2C-37.7,71.1,-52.3,60.3,-60.6,46.8C-68.8,33.3,-70.6,17,-73.6,0.9C-76.7,-15.2,-80.9,-30.5,-75.6,-40.9C-70.4,-51.3,-55.8,-56.9,-41.2,-62.5C-26.5,-68.1,-13.2,-73.7,0.8,-74.9C14.8,-76.1,29.6,-73.4,43.6,-65.9Z"
            transform="translate(100 100)"
          />
        </m.svg>

        <div className="absolute inset-0 animate-particles -z-20 opacity-40"></div>
      </div>

      <main className="relative mx-auto flex max-w-4xl flex-col items-center justify-center gap-10 px-8 py-24 text-center">
        <m.div variants={container} initial="hidden" animate="show" className="space-y-4">
          <m.h1 variants={itemUp} className="text-5xl font-extrabold leading-tight tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B6B] via-[#FFD166] to-[#4D9DE0] animate-gradient-text">
            홍채민 — 개발자
          </m.h1>

          <m.p variants={itemUp} className="mx-auto max-w-2xl text-lg text-zinc-600 dark:text-zinc-300">
            안녕하세요, RTB팀 (막내) 개발자 홍채민입니다.
          </m.p>

          <m.div variants={itemUp} className="mx-auto mt-4 flex max-w-md items-center justify-center">
            <span className="typing text-lg font-medium text-zinc-800 dark:text-zinc-100">{text}</span>
            <span className="blink ml-1 h-6 w-1 rounded bg-zinc-800 dark:bg-zinc-100 align-middle"></span>
          </m.div>
        </m.div>

        {mounted ? (
          <m.div variants={container} initial="hidden" animate="show" className="mt-6 flex flex-wrap items-center justify-center gap-4">
            {/* tablist: role/aria attributes added for accessibility */}
            <div role="tablist" aria-label="Sections" className="flex flex-wrap items-center justify-center gap-4">
              <m.div whileHover={{ scale: 1.03, y: -3 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 300 }} variants={itemUp}>
                <button
                  id="tab-contact"
                  role="tab"
                  aria-selected={tab === 'contact'}
                  aria-controls={`panel-contact`}
                  type="button"
                  className={`${tab === 'contact' ? 'btn-neon' : 'btn-outline'} fade-in`}
                  onClick={() => toggleTab('contact')}
                  onKeyDown={(e: React.KeyboardEvent) => handleKeyToggle(e, 'contact')}
                >
                  Introduce
                </button>
              </m.div>

              <m.div whileHover={{ scale: 1.03, y: -3 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 300 }} variants={itemUp}>
                <button
                  id="tab-projects"
                  role="tab"
                  aria-selected={tab === 'projects'}
                  aria-controls={`panel-projects`}
                  type="button"
                  className={`${tab === 'projects' ? 'btn-neon' : 'btn-outline'} fade-in`}
                  onClick={() => toggleTab('projects')}
                  onKeyDown={(e: React.KeyboardEvent) => handleKeyToggle(e, 'projects')}
                >
                  Hobbies & Likes
                </button>
              </m.div>

              <m.div whileHover={{ scale: 1.03, y: -3 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 300 }} variants={itemUp}>
                <button
                  id="tab-resume"
                  role="tab"
                  aria-selected={tab === 'resume'}
                  aria-controls={`panel-resume`}
                  type="button"
                  className={`${tab === 'resume' ? 'btn-neon' : 'btn-outline'} fade-in`}
                  onClick={() => toggleTab('resume')}
                  onKeyDown={(e: React.KeyboardEvent) => handleKeyToggle(e, 'resume')}
                >
                  Thank you
                </button>
              </m.div>
            </div>
          </m.div>
        ) : (
          // 서버/클라이언트 일치 유지를 위해 마운트 전에는 자리만 차지
          <div className="mt-6" aria-hidden="true" />
        )}

        <div className="mt-6 w-full max-w-3xl">
          {mounted ? (
            <AnimatePresence mode="wait">
              {tab !== 'none' && (
                <m.div
                  key={tab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.36 }}
                  className="card mx-4"
                  role="tabpanel"
                  id={`panel-${tab}`}
                  aria-labelledby={`tab-${tab}`}
                >
                  {tab === 'contact' && (
                    <div>
                      <m.h3 variants={itemUp} className="mb-3 text-2xl font-bold">Introduce</m.h3>

                      <m.div variants={container} initial="hidden" animate="show" className="flex flex-col items-center gap-4">
                        {/* 카드 그리드: 각각 이모지 + 레이블 + 값 */}
                        <div className="mt-2 w-full relative" style={{ padding: 6 }}>
                          {/* 첫째 줄 (간격 더 넓힘) */}
                          <div className="flex w-full justify-center gap-6" style={{ marginBottom: 8 }}>
                            {firstRow.map((p, i) => {
                              const cfg = pillLayout[i];
                              return (
                                <m.span
                                  key={p + i}
                                  initial={{ x: cfg.x, y: cfg.y, rotate: cfg.rot, scale: 0.98, opacity: 0.98 }}
                                  animate={{ y: [cfg.y, cfg.y - 8, cfg.y], rotate: [cfg.rot, cfg.rot + 3, cfg.rot], scale: [0.98, 1.03, 0.98] }}
                                  transition={{ duration: cfg.dur, delay: cfg.delay, repeat: Infinity, ease: "easeInOut" }}
                                  whileHover={{ scale: 1.08, y: cfg.y - 10, rotate: cfg.rot + 6 }}
                                  className="pill inline-flex items-center justify-center"
                                  style={{ margin: 0, zIndex: 60 - i }}
                                >
                                  {p}
                                </m.span>
                              );
                            })}
                          </div>

                          {/* 둘째 줄 (간격 더 넓힘) */}
                          <div className="flex w-full justify-center gap-6" style={{ marginBottom: 8 }}>
                            {secondRow.map((p, j) => {
                              const idx = chunk + j;
                              const cfg = pillLayout[idx];
                              return (
                                <m.span
                                  key={p + idx}
                                  initial={{ x: cfg.x, y: cfg.y, rotate: cfg.rot, scale: 0.98, opacity: 0.98 }}
                                  animate={{ y: [cfg.y, cfg.y - 8, cfg.y], rotate: [cfg.rot, cfg.rot + 3, cfg.rot], scale: [0.98, 1.03, 0.98] }}
                                  transition={{ duration: cfg.dur, delay: cfg.delay, repeat: Infinity, ease: "easeInOut" }}
                                  whileHover={{ scale: 1.08, y: cfg.y - 10, rotate: cfg.rot + 6 }}
                                  className="pill inline-flex items-center justify-center"
                                  style={{ margin: 0, zIndex: 60 - idx }}
                                >
                                  {p}
                                </m.span>
                              );
                            })}
                          </div>

                          {/* 셋째 줄 (간격 더 넓힘) */}
                          <div className="flex w-full justify-center gap-6">
                            {thirdRow.map((p, k) => {
                              const idx = chunk * 2 + k;
                              const cfg = pillLayout[idx];
                              return (
                                <m.span
                                  key={p + idx}
                                  initial={{ x: cfg.x, y: cfg.y, rotate: cfg.rot, scale: 0.98, opacity: 0.98 }}
                                  animate={{ y: [cfg.y, cfg.y - 8, cfg.y], rotate: [cfg.rot, cfg.rot + 3, cfg.rot], scale: [0.98, 1.03, 0.98] }}
                                  transition={{ duration: cfg.dur, delay: cfg.delay, repeat: Infinity, ease: "easeInOut" }}
                                  whileHover={{ scale: 1.08, y: cfg.y - 10, rotate: cfg.rot + 6 }}
                                  className="pill inline-flex items-center justify-center"
                                  style={{ margin: 0, zIndex: 60 - idx }}
                                >
                                  {p}
                                </m.span>
                              );
                            })}
                          </div>

                          {/* 요청된 텍스트: 뱃지 아래에 정렬하여 표시 (수평 간격 축소) */}
                          <m.div variants={itemUp} className="mt-10 inline-grid mx-auto w-1/2 grid-cols-1 sm:grid-cols-3 justify-items-center items-center">
                             <div className="text-center">
                               <div className="text-sm text-zinc-500 dark:text-zinc-400">MBTI</div>
                               <div className="mt-0 font-semibold text-zinc-900 dark:text-zinc-100">INTJ</div>
                             </div>

                             <div className="text-center">
                               <div className="text-sm text-zinc-500 dark:text-zinc-400">좋아하는 동물</div>
                               <div className="mt-0 font-semibold text-zinc-900 dark:text-zinc-100">고양이</div>
                             </div>

                             <div className="text-center">
                               <div className="text-sm text-zinc-500 dark:text-zinc-400">좋아하는 색깔</div>
                               <div className="mt-0 font-semibold text-zinc-900 dark:text-zinc-100">초록색, 파랑색</div>
                             </div>
                           </m.div>
                        </div>
                      </m.div>
                    </div>
                  )}

                  {tab === 'projects' && (
                    <div>
                      <m.h3 variants={itemUp} className="mb-3 text-2xl font-bold">취미 & 좋아하는 것들</m.h3>

                      {/* Projects: 4개의 카드로 분할해서 표시 */}
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <m.div variants={itemUp} className="card p-5">
                          <h4 className="text-lg font-semibold mb-2">애니/만화</h4>
                          {/* 애니 설명 (사용자 요청 텍스트로 정확히 대체) */}
                          <div className="flex flex-wrap justify-center gap-3">
                            {animePills.map((p, i) => {
                              const cfg = animeLayout[i];
                              return (
                                <m.span
                                  key={p}
                                  initial={{ x: cfg.x, y: cfg.y, rotate: cfg.rot, scale: 0.98, opacity: 0.98 }}
                                  animate={{ y: [cfg.y, cfg.y - 6, cfg.y], rotate: [cfg.rot, cfg.rot + 3, cfg.rot], scale: [0.98, 1.02, 0.98] }}
                                  transition={{ duration: cfg.dur, delay: cfg.delay, repeat: Infinity, ease: "easeInOut" }}
                                  whileHover={{ scale: 1.06, y: cfg.y - 8, rotate: cfg.rot + 4 }}
                                  className="pill inline-flex items-center justify-center"
                                  style={{ margin: 0 }}
                                >
                                  {p}
                                </m.span>
                              );
                            })}
                        <m.p variants={itemUp} className="text-sm text-zinc-600 dark:text-zinc-400 mt-3">애니 보는 것을 좋아합니다... 집에 피규어도 많습니다.<br/>(최애 애니가 너무 많아요)</m.p>
                          </div>
                        </m.div>

                        <m.div variants={itemUp} className="card p-5">
                          <h4 className="text-lg font-semibold mb-2">게임</h4>
                          {/* 게임 설명 (사용자 요청 텍스트로 정확히 대체) */}
                          <div className="flex flex-wrap justify-center gap-3">
                            {gamePills.map((p, i) => {
                              const cfg = gameLayout[i];
                              return (
                                <m.span key={p} initial={{ x: cfg.x, y: cfg.y, rotate: cfg.rot, scale: 0.98, opacity: 0.98 }} animate={{ y: [cfg.y, cfg.y - 6, cfg.y], rotate: [cfg.rot, cfg.rot + 3, cfg.rot], scale: [0.98, 1.02, 0.98] }} transition={{ duration: cfg.dur, delay: cfg.delay, repeat: Infinity, ease: "easeInOut" }} whileHover={{ scale: 1.06, y: cfg.y - 8, rotate: cfg.rot + 4 }} className="pill inline-flex items-center justify-center" style={{ margin: 0 }}>{p}</m.span>
                              );
                            })}
                          </div>
                        <m.p variants={itemUp} className="text-sm text-zinc-600 dark:text-zinc-400 mt-6">롤 다이아...이고 싶지만 현실은 브론즈,<br/>but 롤토체스는 에메랄드... 스팀게임도 좋아합니다.<br/>(게임하다가 친구랑 싸운 횟수 n회)</m.p>
                        </m.div>

                        <m.div variants={itemUp} className="card p-5">
                          <h4 className="text-lg font-semibold mb-2">운동</h4>
                          <div className="flex flex-wrap justify-center gap-3">
                            {sportsPills.map((p, i) => {
                              const cfg = sportsLayout[i];
                              return (
                                <m.span key={p} initial={{ x: cfg.x, y: cfg.y, rotate: cfg.rot, scale: 0.98, opacity: 0.98 }} animate={{ y: [cfg.y, cfg.y - 6, cfg.y], rotate: [cfg.rot, cfg.rot + 3, cfg.rot], scale: [0.98, 1.02, 0.98] }} transition={{ duration: cfg.dur, delay: cfg.delay, repeat: Infinity, ease: "easeInOut" }} whileHover={{ scale: 1.06, y: cfg.y - 8, rotate: cfg.rot + 4 }} className="pill inline-flex items-center justify-center" style={{ margin: 0 }}>{p}</m.span>
                              );
                            })}
                          </div>
                        </m.div>

                        <m.div variants={itemUp} className="card p-5">
                          <h4 className="text-lg font-semibold mb-2">예술 & 음악</h4>
                          {/* 예술/음악 설명 (사용자 요청 텍스트로 정확히 대체) */}
                          <div className="flex flex-wrap justify-center gap-3">
                            {artPills.map((p, i) => {
                              const cfg = artLayout[i];
                              return (
                                <m.span key={p} initial={{ x: cfg.x, y: cfg.y, rotate: cfg.rot, scale: 0.98, opacity: 0.98 }} animate={{ y: [cfg.y, cfg.y - 6, cfg.y], rotate: [cfg.rot, cfg.rot + 3, cfg.rot], scale: [0.98, 1.02, 0.98] }} transition={{ duration: cfg.dur, delay: cfg.delay, repeat: Infinity, ease: "easeInOut" }} whileHover={{ scale: 1.06, y: cfg.y - 8, rotate: cfg.rot + 4 }} className="pill inline-flex items-center justify-center" style={{ margin: 0 }}>{p}</m.span>
                              );
                            })}
                          </div>
                        <m.p variants={itemUp} className="text-sm text-zinc-600 dark:text-zinc-400 mt-3">그림도 좋아하고 음악도 좋아합니다<br/>(밴드 경력 있음, 기타, 피아노... 등)</m.p>
                        </m.div>
                      </div>
                    </div>
                  )}

                  {tab === 'resume' && (
                    <div>
                      <m.h3 variants={itemUp} className="mb-3 text-2xl font-bold">잘 부탁드립니다</m.h3>
                      <m.p variants={itemUp} className="text-zinc-700 dark:text-zinc-200 mb-3">좋은 RTB 서비스 만들 수 있도록 노력하겠습니다. 함께 즐겁게 성장하겠습니다.</m.p>
                      <m.div variants={itemUp} className="flex gap-3 justify-center mt-4">
                        <a className="btn-neon" href="https://www.hannah-log.site/develop/blogs" target="_blank" rel="noreferrer">개인 블로그</a>
                        <button className="btn-outline" onClick={() => alert('감사합니다! 연락주시면 상세히 공유드릴게요.')}>chaemin.hong@rsquare.co.kr</button>
                      </m.div>
                    </div>
                  )}
                 </m.div>
               )}
             </AnimatePresence>
           ) : (
             <div aria-hidden="true" />
           )}
         </div>

        <footer className="mt-12 flex w-full items-center justify-between text-sm text-zinc-500">
          <div className="text-right">© {new Date().getFullYear()} Hong</div>
        </footer>
      </main>
    </div>
  );
}
