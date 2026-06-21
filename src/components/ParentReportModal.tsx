import React from 'react';
import { Student } from '../types';
import { X, Calendar, BookOpen, AlertCircle, CheckCircle } from 'lucide-react';

interface ParentReportModalProps {
  student: Student;
  onClose: () => void;
}

export function ParentReportModal({ student, onClose }: ParentReportModalProps) {
  // Statistics calculations
  const totalLessons = student.lessons.length;
  const attendedLessons = student.lessons.filter(l => l.status === 'attended');
  const countAttended = attendedLessons.length;
  
  const missedExcused = student.lessons.filter(l => l.status === 'missed_excused').length;
  const missedUnexcused = student.lessons.filter(l => l.status === 'missed_unexcused').length;
  const totalMissed = missedExcused + missedUnexcused;

  // Homework calculations (count only completed/partially completed ones)
  const lessonsWithHomework = student.lessons.filter(l => (l.homework || l.homeworkStatus) && l.status === 'attended');
  const totalHW = lessonsWithHomework.length;
  const hwCompleted = lessonsWithHomework.filter(l => l.homeworkStatus === 'completed').length;
  const hwPartially = lessonsWithHomework.filter(l => l.homeworkStatus === 'partially').length;

  // Check if there is KTP deviation (lag)
  const ktpLagCount = Math.max(0, student.lessons.filter(l => l.ktpStatus === 'deviated').length - student.lessons.filter(l => l.ktpStatus === 'caught_up').length);
  const hasKtpLag = ktpLagCount > 0;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#12131a] w-full max-w-2xl border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col max-h-[96vh] overflow-hidden text-left animate-fadeIn">
        
        {/* Navigation & Actions of control panel */}
        <div className="flex justify-between items-center pb-4 mb-4 border-b border-white/5 shrink-0">
          <div>
            <h3 className="text-sm uppercase tracking-widest text-[#F4B5CD] font-bold">Оформление отчета для родителей</h3>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1 px-3 border border-white/10 text-white/60 hover:text-white rounded-xl bg-white/5 text-xs transition flex items-center gap-1.5 cursor-pointer font-bold uppercase tracking-wider"
          >
            <X className="w-3.5 h-3.5" />
            <span>Закрыть</span>
          </button>
        </div>
 
        {/* SCREENSHOT STAGE AREA (The actual gorgeous design card parents will receive) */}
        <div className="relative bg-[#0d0f14] border border-white/10 rounded-2xl p-6 text-white shadow-3xl overflow-hidden" id="patent-screenshot-container">
          {/* Soft Glowing Orbs in Background */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#F4B5CD]/5 rounded-full blur-3xl pointer-events-none select-none" />
          <div className="absolute bottom-0 left-0 w-36 h-36 bg-purple-500/5 rounded-full blur-3xl pointer-events-none select-none" />
 
          {/* Accent colored top line strip */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#F4B5CD] to-indigo-400" />
 
          {/* Card Header information */}
          <div className="flex justify-between items-start border-b border-white/5 pb-4 mb-5 relative z-10">
            <div className="flex items-center gap-4">
              <span className="text-5xl select-none bg-white/5 p-2 rounded-2xl border border-white/5">{student.emoji}</span>
              <div>
                <h1 className="text-lg font-serif italic text-white tracking-wide">{student.name}</h1>
                <p className="text-xs text-[#F4B5CD]/80 font-mono tracking-wider uppercase mt-0.5">{student.subject} ({student.gradeClass})</p>
                <p className="text-[10px] text-white/30 font-light mt-0.5">Цель курса: {student.goal}</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[9px] uppercase tracking-[0.2em] font-bold text-white/30 block">Карта Успеваемости</span>
              <p className="text-[9px] text-white/30 mt-1">Оформлено: {new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </div>
 
          {/* Statistics Numeric Matrix (3-column layout) */}
          <div className="grid grid-cols-3 gap-4 mb-5 relative z-10">
            <div className="bg-white/[0.01] border border-white/5 rounded-xl p-3 text-center">
              <p className="text-[9px] uppercase tracking-wider text-white/40">Всего уроков</p>
              <p className="text-2xl font-serif font-semibold text-white mt-1">{totalLessons}</p>
              <p className="text-[9px] text-white/30 font-mono mt-0.5">за все время</p>
            </div>
            <div className="bg-white/[0.01] border border-white/5 rounded-xl p-3 text-center">
              <p className="text-[9px] uppercase tracking-wider text-emerald-300">Посещено</p>
              <p className="text-2xl font-serif font-semibold text-emerald-400 mt-1">{countAttended}</p>
              <p className="text-[9px] text-emerald-500/50 font-mono mt-0.5">уроков пройдено</p>
            </div>
            <div className="bg-white/[0.01] border border-white/5 rounded-xl p-3 text-center">
              <p className="text-[9px] uppercase tracking-wider text-rose-300">Пропущено</p>
              <p className="text-2xl font-serif font-semibold text-rose-400 mt-1">{totalMissed}</p>
              <p className="text-[9px] text-rose-500/50 font-mono mt-0.5">{missedExcused} ув. / {missedUnexcused} неув.</p>
            </div>
          </div>
 
          {/* Details breakdown sections */}
          <div className="space-y-4 relative z-10">
            {/* Homework progress */}
            <div className="bg-white/[0.01] border border-white/5 rounded-xl p-4 flex flex-col justify-center">
              <h4 className="text-xs uppercase tracking-wider text-[#F4B5CD] font-bold flex items-center gap-1.5 mb-2.5 font-sans">
                <BookOpen className="w-3.5 h-3.5" />
                Выполнение домашних заданий
              </h4>
              <p className="text-base font-medium text-emerald-400">
                Выполнено домашних работ: <strong className="text-white text-lg font-mono font-bold">{hwCompleted + hwPartially} из {totalHW}</strong>
              </p>
            </div>

            {/* KTP deviation (lag) */}
            <div className="bg-white/[0.01] border border-white/5 rounded-xl p-4 flex flex-col justify-center">
              <h4 className="text-xs uppercase tracking-wider text-[#F4B5CD] font-bold flex items-center gap-1.5 mb-2.5 font-sans">
                <AlertCircle className="w-3.5 h-3.5" />
                Отставание от программы (КТП)
              </h4>
              <p className={`text-base font-medium ${hasKtpLag ? 'text-rose-400' : 'text-emerald-400'}`}>
                {hasKtpLag ? (
                  <span>Отставание от КТП: <strong className="text-white text-lg font-mono font-bold">{ktpLagCount}</strong> {ktpLagCount === 1 ? 'занятие' : (ktpLagCount > 1 && ktpLagCount < 5) ? 'занятия' : 'занятий'}</span>
                ) : (
                  <span>Идет ровно по КТП (отставаний нет)</span>
                )}
              </p>
            </div>

            {/* KTP Program Progress and Lag alert info */}
            {student.program && (
              <div className="bg-white/[0.01] border border-white/5 rounded-xl p-4">
                <h4 className="text-xs uppercase tracking-wider text-[#F4B5CD] font-bold flex items-center gap-1.5 mb-3 font-sans">
                  <Calendar className="w-3.5 h-3.5 text-[#F4B5CD]" />
                  Учебный план и КТП
                </h4>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-white/80 font-light">
                      Программа обучения: <strong className="text-white font-medium">{student.program.name}</strong>
                    </p>
                    <p className="text-[10px] text-white/40 mt-1">
                      Пройдено тем по плану КТП: {student.program.topics.filter(t => t.status === 'completed').length} из {student.program.topics.length}
                    </p>
                  </div>
                  <div className="shrink-0 select-none">
                    {hasKtpLag ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 text-rose-450 border border-rose-500/20 rounded-xl text-[10px] font-semibold uppercase tracking-wider">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Есть отставание от КТП (на {ktpLagCount} {ktpLagCount === 1 ? 'занятие' : (ktpLagCount > 1 && ktpLagCount < 5) ? 'занятия' : 'занятий'})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl text-[10px] font-semibold uppercase tracking-wider">
                        <CheckCircle className="w-3.5 h-3.5" />
                        Идет ровно по КТП
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footnote */}
          <div className="mt-5 pt-4 border-t border-white/5 flex justify-between items-center text-[9px] text-white/20 select-none">
            <span>Система аналитики прогресса — Отчет успеваемости</span>
            <span>« Дорогу осилит идущий »</span>
          </div>

        </div>

        {/* Action Footer */}
        <div className="mt-4 pt-3 border-t border-white/5 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-[#F4B5CD] hover:bg-[#E598B8] text-black text-xs font-bold uppercase tracking-wider rounded-xl transition duration-200 cursor-pointer"
          >
            Всё готово
          </button>
        </div>

      </div>
    </div>
  );
}
