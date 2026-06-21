import React, { useState } from 'react';
import { SyllabusProgram } from '../types';
import { X, BookOpen, Plus, Trash2, Edit3, Save, CheckCircle, ListPlus, Notebook } from 'lucide-react';

interface ProgramManagerModalProps {
  programs: SyllabusProgram[];
  onSavePrograms: (updatedPrograms: SyllabusProgram[]) => void;
  onClose: () => void;
}

export function ProgramManagerModal({ programs, onSavePrograms, onClose }: ProgramManagerModalProps) {
  const [selectedProgram, setSelectedProgram] = useState<SyllabusProgram | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  // Form states for creating/editing program
  const [programName, setProgramName] = useState('');
  const [programTopicsText, setProgramTopicsText] = useState('');

  const handleSelectProgramForEdit = (prog: SyllabusProgram) => {
    setSelectedProgram(prog);
    setIsAddingNew(false);
    setProgramName(prog.name);
    setProgramTopicsText(prog.topics.join('\n'));
  };

  const handleStartAddNew = () => {
    setSelectedProgram(null);
    setIsAddingNew(true);
    setProgramName('');
    setProgramTopicsText('');
  };

  const handleDeleteProgram = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Вы действительно хотите удалить эту учебную программу? ' +
                       'Это действие не повлияет на уже назначенные курсы учеников, но удалит её из шаблонов.')) {
      const updated = programs.filter(p => p.id !== id);
      onSavePrograms(updated);
      if (selectedProgram?.id === id) {
        setSelectedProgram(null);
      }
    }
  };

  const handleSave = () => {
    if (!programName.trim()) {
      alert('Пожалуйста, заполните название программы.');
      return;
    }

    const topicsArr = programTopicsText
      .split('\n')
      .map(t => t.trim())
      .filter(Boolean);

    if (topicsArr.length === 0) {
      alert('Пожалуйста, введите хотя бы одну тему программы.');
      return;
    }

    if (isAddingNew) {
      const newProg: SyllabusProgram = {
        id: 'prog-' + Date.now(),
        name: programName.trim(),
        topics: topicsArr
      };
      onSavePrograms([...programs, newProg]);
      setIsAddingNew(false);
    } else if (selectedProgram) {
      const updated = programs.map(p => {
        if (p.id === selectedProgram.id) {
          return {
            ...p,
            name: programName.trim(),
            topics: topicsArr
          };
        }
        return p;
      });
      onSavePrograms(updated);
      setSelectedProgram(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn" onClick={onClose}>
      <div 
        className="bg-[#12131a] w-full max-w-4xl border border-white/10 shadow-2xl rounded-2xl overflow-hidden text-left flex flex-col max-h-[90vh] animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-white/5 bg-[#16171f] shrink-0">
          <div className="flex items-center gap-2.5">
            <Notebook className="w-5 h-5 text-[#F4B5CD]" />
            <div>
              <h2 className="text-base font-serif italic text-white">Каталог учебных программ и КТП</h2>
              <p className="text-[10px] text-white/40">Управление шаблонами учебных планов для последующего назначения ученикам</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1 px-3 border border-white/15 text-white/50 hover:text-white rounded-xl bg-white/5 text-xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Закрыть</span>
          </button>
        </div>

        {/* Content Body split */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 min-h-0 divide-y lg:divide-y-0 lg:divide-x divide-white/5">
          
          {/* Left Column: Programs list */}
          <div className="lg:col-span-5 p-5 flex flex-col gap-4 overflow-y-auto max-h-[50vh] lg:max-h-none">
            <div className="flex justify-between items-center">
              <span className="text-[9px] uppercase tracking-widest font-extrabold text-white/40">Доступные программы ({programs.length})</span>
              <button
                type="button"
                onClick={handleStartAddNew}
                className="px-2.5 py-1 bg-[#F4B5CD]/10 hover:bg-[#F4B5CD]/20 text-[#F4B5CD] text-[9px] uppercase tracking-wider font-extrabold rounded-lg border border-[#F4B5CD]/25 flex items-center gap-1 transition"
              >
                <Plus className="w-3 h-3" />
                Новая КТП
              </button>
            </div>

            <div className="space-y-2">
              {programs.length === 0 ? (
                <div className="text-center py-8 text-white/30 text-xs italic">
                  Нет сохраненных учебных планов КТП
                </div>
              ) : (
                programs.map(p => (
                  <div
                    key={p.id}
                    onClick={() => handleSelectProgramForEdit(p)}
                    className={`p-3.5 border rounded-xl transition cursor-pointer flex justify-between items-start ${
                      (selectedProgram?.id === p.id)
                        ? 'bg-[#F4B5CD]/10 border-[#F4B5CD] text-white'
                        : 'bg-white/[0.01] border-white/5 hover:border-white/10 hover:bg-white/[0.02] text-white/80'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-serif italic text-white font-medium">{p.name}</p>
                      <p className="text-[10px] text-white/40 mt-1 flex items-center gap-1">
                        <BookOpen className="w-3 h-3 text-[#F4B5CD]/80" />
                        Планируемых тем по КТП: {p.topics.length}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteProgram(p.id, e)}
                      className="p-1 text-white/30 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
                      title="Удалить из каталога"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right Column: Editor / Form view */}
          <div className="lg:col-span-7 p-6 overflow-y-auto flex flex-col justify-between">
            {selectedProgram || isAddingNew ? (
              <div className="space-y-5 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                    <Edit3 className="w-4 h-4 text-[#F4B5CD]" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      {isAddingNew ? 'Создание программы обучения' : 'Редактировать КТП-программу'}
                    </h3>
                  </div>

                  {/* Program name input */}
                  <div>
                    <label className="block text-[9px] uppercase tracking-widest font-extrabold text-white/45 mb-1.5">
                      Название курса / Программы
                    </label>
                    <input
                      type="text"
                      className="w-full text-xs px-3 py-2 border border-white/10 bg-black/40 text-white placeholder-white/20 focus:border-[#F4B5CD] focus:outline-none rounded-xl font-medium"
                      placeholder="e.g. Подготовка к ЕГЭ Математика (Профильный уровень)"
                      value={programName}
                      onChange={(e) => setProgramName(e.target.value)}
                    />
                  </div>

                  {/* Topics box */}
                  <div className="space-y-1.5 flex-1">
                    <label className="block text-[9px] uppercase tracking-widest font-extrabold text-[#F4B5CD] mb-1">
                      Список тем по КТП (Каждая с новой строки)
                    </label>
                    <textarea
                      className="w-full text-xs font-sans p-3.5 border border-white/10 bg-black/40 text-white placeholder-white/25 focus:border-[#F4B5CD] focus:outline-none h-60 leading-relaxed resize-none rounded-2xl font-light font-mono"
                      placeholder="e.g.&#10;Раздел 1: Тригонометрия&#10;Теория тригонометрического круга&#10;Решение тригонометрических уравнений&#10;Отбор корней на единичной окружности"
                      value={programTopicsText}
                      onChange={(e) => setProgramTopicsText(e.target.value)}
                    />
                    <p className="text-[10px] text-white/30 italic">
                      Каждая заполненная строка автоматически станет отдельным учебным модулем, за которым можно будет зафиксировать факт успешного освоения.
                    </p>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="flex gap-2.5 justify-end mt-4 pt-4 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProgram(null);
                      setIsAddingNew(false);
                    }}
                    className="px-4 py-2 border border-white/5 text-white/50 hover:text-white hover:bg-white/5 text-[10px] tracking-widest uppercase font-bold transition rounded-xl"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="px-5 py-2.5 bg-[#F4B5CD] text-[#12131a] hover:bg-[#E598B8] text-[10px] tracking-widest uppercase font-extrabold transition rounded-xl flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Сохранить изменения
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 text-white/30 space-y-3">
                <BookOpen className="w-10 h-10 text-white/10" />
                <p className="text-xs italic max-w-sm">
                  Выберите программу из списка слева для её редактирования, удаления или нажмите кнопку "+ Новая КТП" для добавления собственной программы обучения.
                </p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
