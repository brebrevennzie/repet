import React, { useState } from 'react';
import { Student, Lesson, Payment } from '../types';
import { Users, Calendar, AlertCircle, TrendingUp, Clock, ShieldAlert, Check, ArrowRight, Trash2, Edit3, PlusCircle, X, ChevronLeft, ChevronRight, Move } from 'lucide-react';

interface DashboardStatsProps {
  students: Student[];
  onSelectStudent: (studentId: string) => void;
  onUpdateStudents: (updatedStudents: Student[]) => void;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({ students, onSelectStudent, onUpdateStudents }) => {
  const activeStudents = students.filter(s => s.isActive);
  const totalStudentsCount = activeStudents.length;

  // Active success toast inside stats if updated
  const [successMsg, setSuccessMsg] = useState('');

  // Active quick editing states
  const [activeAction, setActiveAction] = useState<{
    studentId: string;
    name: string;
    emoji: string;
    subject: string;
    time: string;
    fullSlot: string;
    balance: number;
    isOneTime?: boolean;
    dateStr?: string;
  } | null>(null);

  const [modalHwStatus, setModalHwStatus] = useState<'completed' | 'missed' | 'pending'>('pending');
  const [modalKtpStatus, setModalKtpStatus] = useState<'according' | 'deviated' | 'caught_up'>('according');

  React.useEffect(() => {
    if (activeAction) {
      setModalHwStatus('pending');
      setModalKtpStatus('according');
    }
  }, [activeAction]);

  const [customTimeInput, setCustomTimeInput] = useState('');

  // Selected week offset (0 for current week, 1 for next week)
  const [selectedWeekOffset, setSelectedWeekOffset] = useState<number>(0);

  // Drag and drop states
  const [draggedSlotInfo, setDraggedSlotInfo] = useState<{
    studentId: string;
    slotStr: string;
    isOneTime: boolean;
  } | null>(null);

  // Modal confirm state
  const [dropConfirmState, setDropConfirmState] = useState<{
    studentId: string;
    studentName: string;
    studentEmoji: string;
    originalSlot: string;
    newDay: string;
    newTime: string;
    newDateStr: string;
  } | null>(null);

  const [rescheduleType, setRescheduleType] = useState<'one-time' | 'permanent'>('one-time');
  const [durationChoice, setDurationChoice] = useState<number>(60);

  const [newLessonModalState, setNewLessonModalState] = useState<{
    day: string;
    time: string;
    dateStr: string;
    studentId: string;
    duration: number;
    isOneTime: boolean;
  } | null>(null);

  // Helper to get week dates dynamically based on current time and offset
  const getWeekDates = (offset: number) => {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 is Sunday, 1 is Monday ...
    
    // Distance to Monday
    const distanceToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    
    const monday = new Date();
    monday.setHours(0, 0, 0, 0);
    monday.setDate(now.getDate() + distanceToMonday + offset * 7);

    const dates: string[] = [];
    const labelDates: string[] = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      dates.push(`${yyyy}-${mm}-${dd}`);
      labelDates.push(`${dd}.${mm}`);
    }

    return { dates, labelDates };
  };

  const { dates: weekDates, labelDates: weekLabels } = getWeekDates(selectedWeekOffset);

  const parseSlot = (slotStr: string) => {
    const parts = slotStr.trim().split(/\s+/);
    const day = parts[0] || 'Пн';
    const timePart = parts[1] || '12:00';
    
    // Extract clean HH:MM from timePart, e.g. "16:30"
    const timeMatch = timePart.match(/(\d{2}:\d{2})/);
    const time = timeMatch ? timeMatch[1] : '12:00';
    
    let duration = 60;
    if (slotStr.includes('90') || slotStr.includes('1.5') || slotStr.includes('1,5')) {
      duration = 90;
    }
    return { day, time, duration };
  };

  const formatSlot = (day: string, time: string, duration: number) => {
    return `${day} ${time} (${duration} мин)`;
  };

  const parseTimeToFloat = (timeStr: string): number => {
    const parts = timeStr.trim().split(':');
    const h = parseInt(parts[0], 10) || 8;
    const m = parseInt(parts[1], 10) || 0;
    return h + m / 60;
  };

  const getWeekRangeLabel = (offset: number) => {
    const { dates } = getWeekDates(offset);
    const start = new Date(dates[0]);
    const end = new Date(dates[6]);
    
    const months = [
      'янв', 'фев', 'мар', 'апр', 'май', 'июн',
      'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'
    ];
    
    const startDay = start.getDate();
    const startMonth = months[start.getMonth()];
    const endDay = end.getDate();
    const endMonth = months[end.getMonth()];
    
    return `${startDay} ${startMonth} – ${endDay} ${endMonth}`;
  };

  // Total lessons held across all history
  const totalLessonsHeld = students.reduce(
    (sum, current) => sum + current.lessons.filter(l => l.status === 'attended').length, 
    0
  );

  // Helper to calculate expected and real earnings for current month
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth();
  
  const monthNamesAccusative = [
    'январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
    'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'
  ];
  
  const currentMonthLabel = monthNamesAccusative[currentMonthIdx];

  // Real earnings this month: payments received in current month
  const realEarningsThisMonth = students.reduce((sum, s) => {
    const studentPaymentsThisMonth = s.payments.filter(p => {
      const pDate = new Date(p.date);
      return pDate.getFullYear() === currentYear && pDate.getMonth() === currentMonthIdx;
    });
    return sum + studentPaymentsThisMonth.reduce((acc, p) => acc + p.amount, 0);
  }, 0);

  // Expected earnings this month based on schedule
  const dayMap: { [key: string]: number } = {
    'Пн': 1, 'Вт': 2, 'Ср': 3, 'Чт': 4, 'Пт': 5, 'Сб': 6, 'Вс': 0
  };

  const firstDayOfMonth = new Date(currentYear, currentMonthIdx, 1);
  const lastDayOfMonth = new Date(currentYear, currentMonthIdx + 1, 0);

  const expectedEarningsThisMonth = students.reduce((sum, student) => {
    if (!student.isActive) return sum;
    
    // Parse scheduled weekdays
    const scheduleDays = student.schedule.map(slot => {
      const dayText = slot.trim().substring(0, 2);
      return dayMap[dayText] !== undefined ? dayMap[dayText] : -1;
    }).filter(dayNum => dayNum !== -1);
    
    // Count occurrences of scheduled days in current month
    let occurrences = 0;
    for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
      const d = new Date(currentYear, currentMonthIdx, day);
      if (scheduleDays.includes(d.getDay())) {
        occurrences++;
      }
    }
    
    return sum + (occurrences * student.hourlyRate);
  }, 0);

  // Unpaid balance alerts (students which have negative balanceLessons)
  const debtStudents = students.filter(s => s.isActive && s.balanceLessons < 0);
  const debtCount = debtStudents.length;

  // Average trial score across all students
  let totalMockExamsCount = 0;
  let totalMockScoresPercentage = 0;
  students.forEach(s => {
    s.mockExams.forEach(m => {
      totalMockExamsCount++;
      totalMockScoresPercentage += (m.score / m.maxScore);
    });
  });

  const averageExamPerformancePercent = totalMockExamsCount > 0 
    ? Math.round((totalMockScoresPercentage / totalMockExamsCount) * 100) 
    : 0;

  // Create schedule planner weekly timetable indexer
  const daysOfWeek = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  
  // Group students by scheduled days supporting BOTH permanent and one-time slots
  const scheduleTimetable = daysOfWeek.map((day, dayIdx) => {
    const todayDateStr = weekDates[dayIdx];
    const dayLessons: Array<{
      id: string;
      name: string;
      emoji: string;
      subject: string;
      time: string;
      duration: number;
      fullSlot: string;
      balance: number;
      isOneTime: boolean;
      originalSlot?: string;
      dateStr?: string;
    }> = [];

    students.forEach(s => {
      if (!s.isActive) return;

      // 1. Check one-time reschedules targeting today's date
      s.oneTimeReschedules?.forEach(r => {
        if (r.date === todayDateStr) {
          const parsed = parseSlot(r.newSlot);
          dayLessons.push({
            id: s.id,
            name: s.name,
            emoji: s.emoji,
            subject: s.subject,
            time: parsed.time,
            duration: parsed.duration,
            fullSlot: r.newSlot,
            balance: s.balanceLessons,
            isOneTime: true,
            originalSlot: r.originalSlot,
            dateStr: todayDateStr
          });
        }
      });

      // 2. Check permanent schedule slots
      s.schedule.forEach(slotStr => {
        const parsed = parseSlot(slotStr);
        if (parsed.day === day) {
          // Verify if rescheduled away for today's date
          const isRescheduledAway = s.oneTimeReschedules?.some(
            r => r.date === todayDateStr && parseSlot(r.originalSlot).time === parsed.time && parseSlot(r.originalSlot).day === parsed.day
          );

          if (!isRescheduledAway) {
            dayLessons.push({
              id: s.id,
              name: s.name,
              emoji: s.emoji,
              subject: s.subject,
              time: parsed.time,
              duration: parsed.duration,
              fullSlot: slotStr,
              balance: s.balanceLessons,
              isOneTime: false,
              dateStr: todayDateStr
            });
          }
        }
      });
    });

    // Sort by time
    dayLessons.sort((a, b) => a.time.localeCompare(b.time));

    return {
      day,
      dateLabel: weekLabels[dayIdx],
      dateStr: todayDateStr,
      lessons: dayLessons
    };
  });

  // Action methods
  const handleMarkAttended = (
    studentId: string,
    time: string,
    hwStatus: 'completed' | 'missed' | 'pending' = 'pending',
    ktpStatus: 'according' | 'deviated' | 'caught_up' = 'according',
    dateStr?: string
  ) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const targetDate = dateStr || new Date().toISOString().split('T')[0];

    const updated = students.map(s => {
      if (s.id === studentId) {
        const existingIdx = s.lessons.findIndex(l => l.date === targetDate && l.time === time);
        let newLessons = [...s.lessons];

        if (existingIdx > -1) {
          newLessons[existingIdx] = {
            ...newLessons[existingIdx],
            status: 'attended',
            homeworkStatus: hwStatus,
            ktpStatus: ktpStatus
          };
        } else {
          const newLesson: Lesson = {
            id: 'les-fast-' + Date.now(),
            date: targetDate,
            time: time,
            status: 'attended',
            summary: 'Урок проведен',
            homeworkStatus: hwStatus,
            ktpStatus: ktpStatus,
            isPaid: false
          };
          newLessons = [newLesson, ...newLessons];
        }

        return {
          ...s,
          lessons: newLessons
        };
      }
      return s;
    });

    onUpdateStudents(updated);
    setSuccessMsg(`Отметка: урок у ${student.name} проведен!`);
    setTimeout(() => setSuccessMsg(''), 2550);
    setActiveAction(null);
  };

  const handleMarkCancelled = (studentId: string, time: string, dateStr?: string) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const targetDate = dateStr || new Date().toISOString().split('T')[0];

    const updated = students.map(s => {
      if (s.id === studentId) {
        const existingIdx = s.lessons.findIndex(l => l.date === targetDate && l.time === time);
        let newLessons = [...s.lessons];

        if (existingIdx > -1) {
          newLessons[existingIdx] = {
            ...newLessons[existingIdx],
            status: 'cancelled',
            reason: 'Отменено пользователем'
          };
        } else {
          const newLesson: Lesson = {
            id: 'les-cancel-' + Date.now(),
            date: targetDate,
            time: time,
            status: 'cancelled',
            summary: 'Урок отменен пользователем',
            homeworkStatus: 'pending'
          };
          newLessons = [newLesson, ...newLessons];
        }

        return {
          ...s,
          lessons: newLessons
        };
      }
      return s;
    });

    onUpdateStudents(updated);
    setSuccessMsg(`Отметка: урок у ${student.name} отменен.`);
    setTimeout(() => setSuccessMsg(''), 2550);
    setActiveAction(null);
  };

  const handleMarkPaid = (studentId: string, time: string, dateStr?: string) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const targetDate = dateStr || new Date().toISOString().split('T')[0];

    const updated = students.map(s => {
      if (s.id === studentId) {
        const existingIdx = s.lessons.findIndex(l => l.date === targetDate && l.time === time);
        let newLessons = [...s.lessons];

        if (existingIdx > -1) {
          const currentPaidState = !!newLessons[existingIdx].isPaid;
          newLessons[existingIdx] = {
            ...newLessons[existingIdx],
            isPaid: !currentPaidState
          };
        } else {
          const newLesson: Lesson = {
            id: 'les-fast-' + Date.now(),
            date: targetDate,
            time: time,
            status: 'attended',
            summary: 'Урок проведен по расписанию',
            homeworkStatus: 'pending',
            isPaid: true
          };
          newLessons = [newLesson, ...newLessons];
        }

        return {
          ...s,
          lessons: newLessons
        };
      }
      return s;
    });

    onUpdateStudents(updated);
    setSuccessMsg(`Статус оплаты изменен для ${student.name}!`);
    setTimeout(() => setSuccessMsg(''), 2550);
    setActiveAction(null);
  };

  const handleCreateNewLessonInGrid = () => {
    if (!newLessonModalState) return;
    const { studentId, day, time, duration, isOneTime, dateStr } = newLessonModalState;
    
    if (!studentId) {
      alert('Пожалуйста, выберите ученика!');
      return;
    }
    
    const student = students.find(s => s.id === studentId);
    if (!student) return;
    
    // Check if time is in format HH:MM
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(time.trim())) {
      alert('Введите корректное время в формате ЧЧ:ММ!');
      return;
    }
    
    const formattedSlot = formatSlot(day, time.trim(), duration);
    
    const updated = students.map(s => {
      if (s.id !== studentId) return s;
      
      if (isOneTime) {
        const oneTimeReschedules = s.oneTimeReschedules ? [...s.oneTimeReschedules] : [];
        const newResch = {
          id: 'resch-new-' + Date.now(),
          originalSlot: '',
          newSlot: formattedSlot,
          date: dateStr
        };
        oneTimeReschedules.push(newResch);
        return {
          ...s,
          oneTimeReschedules
        };
      } else {
        const schedule = [...s.schedule, formattedSlot];
        return {
          ...s,
          schedule
        };
      }
    });
    
    onUpdateStudents(updated);
    setSuccessMsg(isOneTime ? `Разовый урок добавлен на ${day} ${time}!` : `Регулярный урок (${day} ${time}) добавлен в сетку!`);
    setTimeout(() => setSuccessMsg(''), 2500);
    setNewLessonModalState(null);
  };

  const handleQuickPayment = (studentId: string, count: number) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const cost = student.hourlyRate * count;
    const payment: Payment = {
      id: 'pay-fast-' + Date.now(),
      date: new Date().toISOString().split('T')[0],
      amount: cost,
      lessonsPaid: count,
      notes: `Быстрое пополнение (+${count} зан.)`,
      method: 'СБП'
    };

    const updated = students.map(s => {
      if (s.id === studentId) {
        return {
          ...s,
          balanceLessons: s.balanceLessons + count,
          payments: [payment, ...s.payments]
        };
      }
      return s;
    });

    onUpdateStudents(updated);
    setSuccessMsg(`Баланс пополнен на +${count} занятий для ${student.emoji} ${student.name.split(' ')[0]}!`);
    setTimeout(() => setSuccessMsg(''), 2500);
    setActiveAction(null);
  };

  const handleMoveSlotDay = (studentId: string, oldSlot: string, newDay: string) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const parsed = parseSlot(oldSlot);
    const newSlot = formatSlot(newDay, parsed.time, parsed.duration);

    const updated = students.map(s => {
      if (s.id === studentId) {
        return {
          ...s,
          schedule: s.schedule.map(slot => {
            const parsedSlot = parseSlot(slot);
            if (parsedSlot.day === parsed.day && parsedSlot.time === parsed.time) {
              return newSlot;
            }
            return slot;
          })
        };
      }
      return s;
    });

    onUpdateStudents(updated);
    setSuccessMsg(`Урок перенесен на ${newSlot}!`);
    setTimeout(() => setSuccessMsg(''), 2500);
    setActiveAction(null);
  };

  const handleUpdateTime = (studentId: string, oldSlot: string, newTime: string) => {
    if (!newTime.trim()) return;
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const parsed = parseSlot(oldSlot);
    const newSlot = formatSlot(parsed.day, newTime.trim(), parsed.duration);

    const updated = students.map(s => {
      if (s.id === studentId) {
        return {
          ...s,
          schedule: s.schedule.map(slot => {
            const parsedSlot = parseSlot(slot);
            if (parsedSlot.day === parsed.day && parsedSlot.time === parsed.time) {
              return newSlot;
            }
            return slot;
          })
        };
      }
      return s;
    });

    onUpdateStudents(updated);
    setSuccessMsg(`Время урока успешно изменено на ${newSlot}!`);
    setTimeout(() => setSuccessMsg(''), 2500);
    setCustomTimeInput('');
    setActiveAction(null);
  };

  const handleDeleteSlot = (studentId: string, slotStr: string, currentIsOneTime: boolean = false) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const confirmMsg = currentIsOneTime 
      ? `Вы уверены, что хотите отменить этот разовый перенос для ${student.name}? Восстановится обычный слот.`
      : `Вы уверены, что хотите удалить слот "${slotStr}" из расписания ${student.name}?`;

    if (window.confirm(confirmMsg)) {
      const updated = students.map(s => {
         if (s.id === studentId) {
           if (currentIsOneTime) {
             return {
               ...s,
               oneTimeReschedules: s.oneTimeReschedules?.filter(r => r.newSlot !== slotStr) || []
             };
           } else {
             return {
               ...s,
               schedule: s.schedule.filter(slot => {
                 const slotParsed = parseSlot(slot);
                 const targetParsed = parseSlot(slotStr);
                 return !(slotParsed.day === targetParsed.day && slotParsed.time === targetParsed.time);
               })
             };
           }
         }
         return s;
      });

      onUpdateStudents(updated);
      setSuccessMsg(currentIsOneTime ? `Разовый перенос отменен.` : `Слот удален.`);
      setTimeout(() => setSuccessMsg(''), 2500);
      setActiveAction(null);
    }
  };

  // Drag and Drop implementation
  const handleDragStart = (e: React.DragEvent, studentId: string, slotStr: string, isOneTime: boolean) => {
    setDraggedSlotInfo({ studentId, slotStr, isOneTime });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetDay: string, targetDateStr: string) => {
    e.preventDefault();
    if (!draggedSlotInfo) return;

    // Calculate mouse coordinates relative to the day grid column
    const rect = e.currentTarget.getBoundingClientRect();
    const relativeY = e.clientY - rect.top;
    const offsetPercentage = relativeY / rect.height;

    // Map 0-1 percentage to 14 hour range (8:00 to 22:00)
    const hourFloat = 8 + offsetPercentage * 14;

    // Round to nearest 30 mins
    const totalMinutes = Math.round((hourFloat * 60) / 30) * 30;
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;

    // Keep times in range 08:00 to 21:30 (ending by 22:00)
    const finalH = Math.min(Math.max(h, 8), 21);
    const finalM = finalH === 21 ? 0 : m;

    const newTimeStr = `${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;

    const student = students.find(s => s.id === draggedSlotInfo.studentId);
    if (!student) return;

    const parsedOrig = parseSlot(draggedSlotInfo.slotStr);

    setDurationChoice(parsedOrig.duration);
    setRescheduleType(draggedSlotInfo.isOneTime ? 'one-time' : 'permanent');

    setDropConfirmState({
      studentId: student.id,
      studentName: student.name,
      studentEmoji: student.emoji,
      originalSlot: draggedSlotInfo.slotStr,
      newDay: targetDay,
      newTime: newTimeStr,
      newDateStr: targetDateStr
    });

    setDraggedSlotInfo(null);
  };

  const handleSaveReschedule = (
    studentId: string,
    originalSlot: string,
    newDay: string,
    newTime: string,
    type: 'one-time' | 'permanent',
    duration: number,
    targetDateStr: string
  ) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const formattedNewSlot = formatSlot(newDay, newTime, duration);

    const updated = students.map(s => {
      if (s.id !== studentId) return s;

      let schedule = [...s.schedule];
      let oneTimeReschedules = s.oneTimeReschedules ? [...s.oneTimeReschedules] : [];

      if (type === 'permanent') {
        const parsedOrig = parseSlot(originalSlot);
        // Look up and replace the old permanent slot in the schedule
        let found = false;
        schedule = schedule.map(slot => {
          const parsedSlot = parseSlot(slot);
          if (parsedSlot.day === parsedOrig.day && parsedSlot.time === parsedOrig.time) {
            found = true;
            return formattedNewSlot;
          }
          return slot;
        });

        // If it was not found (maybe they dragged a one-time slot originally), append it!
        if (!found) {
          schedule.push(formattedNewSlot);
        }

        // Clean up old override if dragging from a one-time slot
        oneTimeReschedules = oneTimeReschedules.filter(r => r.newSlot !== originalSlot);
      } else {
        // One-time override on this specific week date
        const newResch = {
          id: 'resch-' + Date.now(),
          originalSlot: originalSlot,
          newSlot: formattedNewSlot,
          date: targetDateStr
        };
        oneTimeReschedules.push(newResch);
      }

      return {
        ...s,
        schedule,
        oneTimeReschedules
      };
    });

    onUpdateStudents(updated);
    setSuccessMsg(type === 'permanent' ? 'Расписание изменено на постоянной основе!' : `Перенесено разово на ${newDay} ${newTime}!`);
    setTimeout(() => setSuccessMsg(''), 2500);
    setDropConfirmState(null);
    setActiveAction(null);
  };

  const handleChangeDuration = (studentId: string, slotStr: string, currentIsOneTime: boolean, newDuration: number) => {
    const parsed = parseSlot(slotStr);
    const formattedSlot = formatSlot(parsed.day, parsed.time, newDuration);

    const updated = students.map(s => {
      if (s.id !== studentId) return s;

      if (currentIsOneTime) {
        // One-time reschedule
        const oneTimeReschedules = s.oneTimeReschedules?.map(r => {
          if (r.newSlot === slotStr) {
            return {
              ...r,
              newSlot: formattedSlot
            };
          }
          return r;
        }) || [];
        return { ...s, oneTimeReschedules };
      } else {
        // Permanent schedule
        const schedule = s.schedule.map(slot => {
          const slotParsed = parseSlot(slot);
          if (slotParsed.day === parsed.day && slotParsed.time === parsed.time) {
            return formattedSlot;
          }
          return slot;
        });
        return { ...s, schedule };
      }
    });

    onUpdateStudents(updated);
    setSuccessMsg(`Длительность изменена на ${newDuration === 60 ? '1 час' : '1.5 часа'}`);
    setTimeout(() => setSuccessMsg(''), 2500);
    
    // Refresh modal info
    if (activeAction) {
      setActiveAction(prev => prev ? {
        ...prev,
        fullSlot: formattedSlot
      } : null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert Success notification */}
      {successMsg && (
        <div className="fixed top-4 right-4 z-[100] bg-[#12131a] border border-[#F4B5CD] text-white p-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-slideUp">
          <div className="w-6 h-6 rounded-lg bg-[#F4B5CD]/20 flex items-center justify-center border border-[#F4B5CD]/30 text-[#F4B5CD]">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-medium">{successMsg}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-[#12131a] p-5 border border-white/5 rounded-2xl flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#F4B5CD]/10 flex items-center justify-center shrink-0 border border-[#F4B5CD]/20">
            <Users className="w-5 h-5 text-[#F4B5CD]" />
          </div>
          <div>
            <span className="text-[10px] text-white/40 font-serif italic tracking-wide block">Ученики</span>
            <span className="text-xl font-mono font-bold text-white">{totalStudentsCount}</span>
            <span className="text-[9px] text-white/30 block">активных договоров</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#12131a] p-5 border border-white/5 rounded-2xl flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#F4B5CD]/10 flex items-center justify-center shrink-0 border border-[#F4B5CD]/20">
            <TrendingUp className="w-5 h-5 text-[#F4B5CD]" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[10px] text-white/40 font-serif italic tracking-wide block capitalize">Заработок за {currentMonthLabel}</span>
            <div className="mt-1 space-y-0.5">
              <span className="text-xs font-mono font-bold text-white block truncate">Ожидаемый: <span className="text-[#F4B5CD]">{expectedEarningsThisMonth.toLocaleString()} ₽</span></span>
              <span className="text-xs font-mono text-emerald-450 block truncate">Реальный: <span className="text-emerald-400">{realEarningsThisMonth.toLocaleString()} ₽</span></span>
            </div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#12131a] p-5 border border-white/5 rounded-2xl flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#F4B5CD]/10 flex items-center justify-center shrink-0 border border-[#F4B5CD]/20">
            <TrendingUp className="w-5 h-5 text-[#F4B5CD]" />
          </div>
          <div>
            <span className="text-[10px] text-white/40 font-serif italic tracking-wide block">Успеваемость</span>
            <span className="text-xl font-mono font-bold text-white">{averageExamPerformancePercent}%</span>
            <span className="text-[9px] text-white/30 block">ср. балл по пробникам</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-[#12131a] p-5 border border-white/5 rounded-2xl flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-rose-950/20 flex items-center justify-center shrink-0 border border-rose-900/35">
            <ShieldAlert className={`w-5 h-5 ${debtCount > 0 ? 'text-rose-400 animate-pulse' : 'text-white/20'}`} />
          </div>
          <div>
            <span className="text-[10px] text-white/40 font-serif italic tracking-wide block">Долги по оплате</span>
            <span className={`text-xl font-mono font-bold ${debtCount > 0 ? 'text-rose-400' : 'text-white'}`}>
              {debtCount}
            </span>
            <span className="text-[9px] text-white/30 block">требуют пополнения</span>
          </div>
        </div>
      </div>

      {/* Week Timetable Agenda Grid */}
      <div className="bg-[#12131a] p-6 border border-white/5 rounded-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-radial-at-t from-[#F4B5CD]/5 via-transparent to-transparent pointer-events-none" />
        
        {/* Header Toolbar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-5 mb-5 relative z-10">
          <div>
            <h3 className="font-serif italic text-white text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#F4B5CD]" />
              Интерактивная сетка расписания (8:00 – 22:00)
            </h3>
            <p className="text-xs text-white/40 mt-1 font-light">
              Наведите и потяните карточку урока в любое окно для изменения дня/времени. Нажмите для детального контроля.
            </p>
          </div>
          
          {/* Week Toggle Tabs */}
          <div className="flex items-center gap-1.5 bg-black/45 p-1 rounded-xl border border-white/5 shadow-inner self-stretch md:self-auto">
            <button
              onClick={() => setSelectedWeekOffset(prev => prev - 1)}
              className="p-1 text-white/50 hover:text-[#F4B5CD] hover:bg-zinc-800 transition rounded-lg"
              title="Предыдущая неделя"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            
            <button
              onClick={() => setSelectedWeekOffset(0)}
              className={`px-3 py-1 text-[10px] uppercase tracking-wider rounded-lg border transition ${
                selectedWeekOffset === 0
                  ? 'bg-[#F4B5CD]/15 text-[#F4B5CD] border-[#F4B5CD]/35 backdrop-blur-md font-extrabold shadow-sm'
                  : 'bg-white/[0.02] text-white/50 border-transparent hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              Эта неделя ({getWeekRangeLabel(0)})
            </button>

            <button
              onClick={() => setSelectedWeekOffset(1)}
              className={`px-3 py-1 text-[10px] uppercase tracking-wider rounded-lg border transition ${
                selectedWeekOffset === 1
                  ? 'bg-[#F4B5CD]/15 text-[#F4B5CD] border-[#F4B5CD]/35 backdrop-blur-md font-extrabold shadow-sm'
                  : 'bg-white/[0.02] text-white/50 border-transparent hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              След. неделя ({getWeekRangeLabel(1)})
            </button>

            <button
              onClick={() => setSelectedWeekOffset(prev => prev + 1)}
              className="p-1 text-white/50 hover:text-[#F4B5CD] hover:bg-zinc-800 transition rounded-lg"
              title="Следующая неделя"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Timetable Scroll Container */}
        <div className="overflow-x-auto pb-4 scroll-smooth no-scrollbar">
          <div className="min-w-[950px] pr-2">
            <div className="flex">
              {/* Left Column: Hours axis */}
              <div className="w-14 shrink-0 flex flex-col pt-10 pb-1">
                {Array.from({ length: 15 }).map((_, i) => {
                  const hour = 8 + i;
                  return (
                    <div 
                      key={hour} 
                      className="text-right pr-3.5 font-mono text-[9px] text-white/30 h-[45px] flex items-start justify-end pt-1 select-none"
                    >
                      {String(hour).padStart(2, '0')}:00
                    </div>
                  );
                })}
              </div>

              {/* 7 Columns for Weekdays */}
              <div className="flex-1 grid grid-cols-7 gap-2 relative">
                {scheduleTimetable.map(({ day, dateLabel, dateStr, lessons }, dayIdx) => {
                  const isToday = new Date().toISOString().split('T')[0] === dateStr;
                  const isActiveDragOver = draggedSlotInfo !== null;
                  
                  return (
                    <div key={day} className="flex flex-col">
                      {/* Day Header */}
                      <div className={`text-center py-2 px-2 border-b rounded-t-xl mb-1.5 transition flex flex-col justify-center shrink-0 ${
                        isToday 
                          ? 'bg-[#F4B5CD]/15 border-[#F4B5CD]/75 text-white' 
                          : 'bg-zinc-900/60 border-white/5 text-white/70'
                      }`}>
                        <span className="text-[11px] font-bold font-serif text-[#F4B5CD] leading-none">{day}</span>
                        <span className="text-[8px] font-mono opacity-55 mt-0.5 leading-none">{dateLabel}</span>
                      </div>

                      {/* Day Body Column Container - Drop Zone */}
                      <div
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, day, dateStr)}
                        onClick={(e) => {
                          // Prevent clicks originating from lesson overlays inside this container
                          if (e.target !== e.currentTarget) return;

                          const rect = e.currentTarget.getBoundingClientRect();
                          const relativeY = e.clientY - rect.top;
                          const offsetPercentage = relativeY / rect.height;

                          // Map 0-1 percentage to 14 hour range (8:00 to 22:00)
                          const hourFloat = 8 + offsetPercentage * 14;

                          // Round to nearest 30 mins
                          const totalMinutes = Math.round((hourFloat * 60) / 30) * 30;
                          const h = Math.floor(totalMinutes / 60);
                          const m = totalMinutes % 60;

                          // Keep times in range 08:00 to 21:30 (ending by 22:00)
                          const finalH = Math.min(Math.max(h, 8), 21);
                          const finalM = finalH === 21 ? 0 : m;

                          const clickedTimeStr = `${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;
                          
                          setNewLessonModalState({
                            day,
                            time: clickedTimeStr,
                            dateStr,
                            studentId: '',
                            duration: 60,
                            isOneTime: false
                          });
                        }}
                        className={`relative rounded-b-xl border transition-all duration-300 cursor-pointer ${
                          isToday ? 'bg-[#F4B5CD]/[0.02] border-[#F4B5CD]/20' : 'bg-black/30 border-white/5'
                        } ${
                          isActiveDragOver ? 'border-dashed border-[#F4B5CD]/40 bg-[#F4B5CD]/[0.05]' : 'hover:border-white/10'
                        }`}
                        title="Кликните на свободное время для быстрой записи!"
                        style={{ height: `${14 * 45}px` }} // 14 intervals * 45px = 630px
                      >
                        {/* Background Hour Lines */}
                        {Array.from({ length: 14 }).map((_, i) => (
                          <div
                            key={i}
                            className="absolute left-0 right-0 border-t border-white/[0.03] pointer-events-none"
                            style={{ top: `${(i / 13.9) * 100}%` }}
                          />
                        ))}

                        {/* Lessons Overlays */}
                        {lessons.map((les, idx) => {
                          const startHourFloat = parseTimeToFloat(les.time);
                          const offsetHours = Math.max(0, startHourFloat - 8);
                          // Bound to maximum 14 intervals
                          const topPercent = Math.min(95, (offsetHours / 14) * 100);
                          
                          const durationHours = les.duration / 60;
                          const heightPercent = (durationHours / 14) * 100;
                          
                          const studentRef = students.find(s => s.id === les.id);
                          const matchingLesson = studentRef?.lessons.find(l => l.date === les.dateStr && l.time === les.time);
                          const isLessonPaid = matchingLesson?.isPaid === true;

                          return (
                            <div
                              key={les.id + '-' + idx}
                              draggable="true"
                              onDragStart={(e) => handleDragStart(e, les.id, les.fullSlot, les.isOneTime)}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveAction({
                                  studentId: les.id,
                                  name: les.name,
                                  emoji: les.emoji,
                                  subject: les.subject,
                                  time: les.time,
                                  fullSlot: les.fullSlot,
                                  balance: les.balance,
                                  isOneTime: les.isOneTime,
                                  dateStr: les.dateStr
                                });
                                setCustomTimeInput(les.time);
                              }}
                              className={`absolute left-1 right-1 p-2 rounded-xl border text-left cursor-grab active:cursor-grabbing hover:scale-[1.02] transition-all duration-200 shadow-xl select-none group flex flex-col justify-between overflow-hidden ${
                                les.isOneTime 
                                  ? 'bg-[#E598B8]/15 border-dashed border-[#E598B8]/60 text-white hover:border-[#E598B8]'
                                  : isLessonPaid
                                    ? 'bg-[#181922]/90 border-emerald-505/20 text-white hover:bg-[#1f212d]'
                                    : 'bg-[#241a15]/95 border-amber-500/40 text-white hover:bg-[#2e211a/95] shadow-[0_0_12px_rgba(245,158,11,0.06)]'
                              }`}
                              style={{ 
                                top: `${topPercent}%`, 
                                height: `calc(${heightPercent}% - 4px)`,
                                minHeight: '38px',
                                zIndex: 10
                              }}
                              title="Потяните для переноса или нажмите для настройки"
                            >
                              {/* Drag Handles inside Card */}
                              <div className="flex items-center justify-between min-w-0 pr-0.5">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-xs select-none shrink-0">{les.emoji}</span>
                                  <span className="text-[10px] font-bold truncate text-white leading-tight">
                                    {les.name.split(' ')[0]}
                                  </span>
                                </div>
                                <Move className="w-2.5 h-2.5 text-white/15 group-hover:text-[#F4B5CD]/70 shrink-0 select-none pointer-events-none" />
                              </div>

                              <div className="flex items-end justify-between mt-0.5 gap-1 select-none pointer-events-none">
                                <span className="text-[8px] opacity-40 uppercase truncate font-mono tracking-wider">
                                  {les.subject.split(' ')[0]}
                                </span>
                                
                                <div className="flex items-center gap-1 shrink-0">
                                  <span className={`text-[8px] font-bold font-mono px-1 py-0.2 rounded-sm ${
                                    isLessonPaid 
                                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                      : 'bg-amber-500/15 text-amber-400 border border-amber-500/25 animate-pulse'
                                  }`}>
                                    {isLessonPaid ? '✓' : '₽'}
                                  </span>

                                  <span className={`text-[8px] font-bold font-mono px-1 py-0.2 rounded-sm ${
                                    les.isOneTime 
                                      ? 'bg-[#E598B8]/20 text-[#E598B8]' 
                                      : 'bg-[#F4B5CD]/5 text-[#F4B5CD]'
                                  }`}>
                                    {les.time}
                                    <span className="opacity-60 ml-0.5 text-[7px] font-normal">
                                      ({les.duration === 90 ? '1.5ч' : '1ч'})
                                    </span>
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Drop helper legend */}
        <div className="mt-4 pt-3 border-t border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[10px] text-white/40">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="w-2 h-2 rounded bg-[#F4B5CD]" />
            <span>Обычный урок</span>
            <span className="w-2 h-2 rounded bg-transparent border border-dashed border-[#E598B8] ml-3" />
            <span>Разовый перенос (только на этой неделе)</span>
          </div>
          <div className="italic font-light">
            💡 Коснитесь любого слота для управления временем, балансом и выбора длительности (60 или 90 мин).
          </div>
        </div>
      </div>

      {/* Debt details alert notifier banner if critical */}
      {debtCount > 0 && (
        <div className="bg-rose-950/15 border border-rose-900/35 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-rose-300">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <p className="font-serif italic text-white text-sm">Обнаружены задолженности у учеников!</p>
              <p className="text-xs text-rose-400/80 mt-0.5">
                Баланс платных занятий стал отрицательным. Потребуется пополнение абонемента:
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 justify-start md:justify-end">
            {debtStudents.map(s => (
              <button
                key={s.id}
                onClick={() => onSelectStudent(s.id)}
                className="bg-[#12131a] hover:bg-rose-950/50 text-rose-300 px-3 py-1 text-xs font-serif italic border border-rose-900/40 rounded-xl transition duration-200"
              >
                {s.emoji} {s.name.split(' ')[0]} ({s.balance} зан.)
              </button>
            ))}
          </div>
        </div>
      )}

      {/* QUICK INSTANT INTERACTION MODAL (Zero Noise, High Performance Control Panel) */}
      {activeAction && (() => {
        const parsedMod = parseSlot(activeAction.fullSlot);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-fadeIn" onClick={() => setActiveAction(null)}>
            <div 
              className="bg-[#12131a] w-full max-w-sm border border-white/10 shadow-2xl rounded-2xl overflow-hidden animate-slideUp text-left"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Soft Pastel Header */}
              <div className="p-4 bg-gradient-to-r from-purple-950/30 to-[#F4B5CD]/10 border-b border-white/5 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="text-2xl select-none">{activeAction.emoji}</span>
                  <div>
                    <h3 className="text-sm font-serif italic text-white font-bold">{activeAction.name}</h3>
                    <p className="text-[9px] text-[#F4B5CD] uppercase tracking-widest font-mono">{activeAction.subject}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveAction(null)}
                  className="p-1 border border-white/10 text-white/50 hover:text-white hover:bg-white/5 transition rounded-xl"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {(() => {
                  const sRef = students.find(s => s.id === activeAction.studentId);
                  const matchingLesson = sRef?.lessons.find(l => l.date === activeAction.dateStr && l.time === activeAction.time);
                  const isConducted = matchingLesson?.status === 'attended';
                  const isCancelled = matchingLesson?.status === 'cancelled';
                  const isPaid = matchingLesson?.isPaid === true;

                  return (
                    <>
                      {/* Subscription balance info */}
                      <div className="flex justify-between items-center bg-white/[0.02] p-3 rounded-xl border border-white/5 text-xs">
                        <div>
                          <span className="text-white/40 block text-[9px] uppercase tracking-wider">Дата урока</span>
                          <span className="text-xs font-mono font-bold text-white">
                            {activeAction.dateStr || 'Сегодня'}
                          </span>
                        </div>
                        <div>
                          <span className="text-white/40 block text-[9px] uppercase tracking-wider">Текущий слот</span>
                          <span className="text-xs font-mono font-bold text-white bg-white/5 px-2 py-0.5 rounded border border-white/5">
                            {activeAction.fullSlot}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3 pt-1">
                        {/* Homework Status Selection Panel */}
                        <div className="bg-white/[0.02] p-3 rounded-xl border border-white/5 space-y-2">
                          <span className="text-white/45 block text-[9px] uppercase tracking-wider font-mono font-bold">Домашнее задание к уроку:</span>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => setModalHwStatus('completed')}
                              className={`py-1.5 px-1 text-[9px] font-extrabold uppercase tracking-wider rounded-lg border transition duration-150 cursor-pointer ${
                                modalHwStatus === 'completed'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                  : 'bg-white/5 text-white/40 border-transparent hover:bg-white/10 hover:text-white/80'
                              }`}
                            >
                              Сделано
                            </button>
                            <button
                              type="button"
                              onClick={() => setModalHwStatus('missed')}
                              className={`py-1.5 px-1 text-[9px] font-extrabold uppercase tracking-wider rounded-lg border transition duration-150 cursor-pointer ${
                                modalHwStatus === 'missed'
                                  ? 'bg-rose-500/10 text-rose-455 border-rose-500/30'
                                  : 'bg-white/5 text-white/40 border-transparent hover:bg-white/10 hover:text-white/80'
                              }`}
                            >
                              Не сделано
                            </button>
                            <button
                              type="button"
                              onClick={() => setModalHwStatus('pending')}
                              className={`py-1.5 px-1 text-[9px] font-extrabold uppercase tracking-wider rounded-lg border transition duration-150 cursor-pointer ${
                                modalHwStatus === 'pending'
                                  ? 'bg-white/10 text-white border-white/10'
                                  : 'bg-white/5 text-white/40 border-transparent hover:bg-white/10 hover:text-white/80'
                              }`}
                            >
                              Не задано
                            </button>
                          </div>
                        </div>

                        {/* KTP Alignment Selection Panel */}
                        <div className="bg-white/[0.02] p-3 rounded-xl border border-white/5 space-y-2">
                          <span className="text-white/45 block text-[9px] uppercase tracking-wider font-mono font-bold">Программа КТП на уроке:</span>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => setModalKtpStatus('according')}
                              className={`flex-1 py-1.5 px-2 text-[9px] font-extrabold uppercase tracking-wider rounded-lg border transition duration-150 cursor-pointer min-w-[70px] whitespace-nowrap text-center ${
                                modalKtpStatus === 'according'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                  : 'bg-white/5 text-white/40 border-transparent hover:bg-white/10 hover:text-white/70'
                              }`}
                            >
                              Идем по КТП
                            </button>
                            <button
                              type="button"
                              onClick={() => setModalKtpStatus('deviated')}
                              className={`flex-1 py-1.5 px-2 text-[9px] font-extrabold uppercase tracking-wider rounded-lg border transition duration-150 cursor-pointer min-w-[110px] whitespace-nowrap text-center ${
                                modalKtpStatus === 'deviated'
                                  ? 'bg-[#F4B5CD]/10 text-[#F4B5CD] border-[#F4B5CD]/30'
                                  : 'bg-white/5 text-white/40 border-transparent hover:bg-white/10 hover:text-white/70'
                              }`}
                            >
                              Отошли от программы
                            </button>
                            <button
                              type="button"
                              onClick={() => setModalKtpStatus('caught_up')}
                              className={`flex-1 py-1.5 px-2 text-[9px] font-extrabold uppercase tracking-wider rounded-lg border transition duration-150 cursor-pointer min-w-[115px] whitespace-nowrap text-center ${
                                modalKtpStatus === 'caught_up'
                                  ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                                  : 'bg-white/5 text-white/40 border-transparent hover:bg-white/10 hover:text-white/70'
                              }`}
                            >
                              Догнали программу
                            </button>
                          </div>
                        </div>

                        {/* Option 1: Проведено */}
                        <button
                          onClick={() => handleMarkAttended(activeAction.studentId, activeAction.time, modalHwStatus, modalKtpStatus, activeAction.dateStr)}
                          className={`w-full py-2.5 border rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-sm text-[10px] uppercase tracking-widest font-bold ${
                            isConducted 
                              ? 'bg-emerald-500/20 border-emerald-505/40 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.1)]' 
                              : 'bg-[#F4B5CD]/5 hover:bg-[#F4B5CD]/12 border-[#F4B5CD]/20 text-[#F4B5CD]'
                          }`}
                        >
                          <span>{isConducted ? '✓ Проведен' : 'Отметить: Проведен'}</span>
                        </button>

                        {/* Option 2: Оплачено */}
                        <button
                          onClick={() => handleMarkPaid(activeAction.studentId, activeAction.time, activeAction.dateStr)}
                          className={`w-full py-2.5 border rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-sm text-[10px] uppercase tracking-widest font-bold ${
                            isPaid 
                              ? 'bg-emerald-500/20 border-emerald-505/45 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.1)]' 
                              : 'bg-amber-500/5 hover:bg-amber-500/12 border-amber-500/20 text-amber-400'
                          }`}
                        >
                          <span>{isPaid ? '✓ Оплачен' : 'Отметить: Оплачен'}</span>
                        </button>

                        {/* Option 3: Отменено */}
                        <button
                          onClick={() => handleMarkCancelled(activeAction.studentId, activeAction.time, activeAction.dateStr)}
                          className={`w-full py-2.5 border rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-sm text-[10px] uppercase tracking-widest font-bold ${
                            isCancelled 
                              ? 'bg-rose-500/15 border-rose-500/30 text-rose-450 font-bold' 
                              : 'bg-rose-500/5 hover:bg-rose-500/12 border-rose-500/20 text-rose-400'
                          }`}
                        >
                          <span>{isCancelled ? '✓ Отменен' : 'Отметить: Отменен'}</span>
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        );
      })()}

      {/* CONFIRM DRAG DROP RESCHEDULE MODAL (supports both one-time vs permanent choices) */}
      {dropConfirmState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-sm">
          <div className="bg-[#12131a] w-full max-w-sm border border-[#F4B5CD]/30 shadow-2xl rounded-2xl overflow-hidden text-left p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
              <span className="text-2xl">{dropConfirmState.studentEmoji}</span>
              <div>
                <h3 className="text-xs text-[#F4B5CD] font-mono uppercase tracking-widest font-bold">Подтвердите перенос урока</h3>
                <h4 className="text-sm font-serif italic text-white font-bold">{dropConfirmState.studentName}</h4>
              </div>
            </div>

            <div className="bg-white/[0.02] p-3 border border-white/5 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between items-center opacity-65">
                <span>Откуда:</span>
                <span className="font-mono text-rose-300 line-through">{dropConfirmState.originalSlot}</span>
              </div>
              <div className="flex justify-between items-center text-[#F4B5CD] font-bold">
                <span>Куда:</span>
                <span className="font-mono">{dropConfirmState.newDay} {dropConfirmState.newTime} ({durationChoice} мин)</span>
              </div>
            </div>

            {/* Selection Options */}
            <div className="space-y-2">
              <span className="block text-[9px] uppercase tracking-widest font-bold text-white/40">Какой тип переноса применить?</span>
              
              {/* Option A: One-time */}
              <button
                onClick={() => handleSaveReschedule(
                  dropConfirmState.studentId,
                  dropConfirmState.originalSlot,
                  dropConfirmState.newDay,
                  dropConfirmState.newTime,
                  'one-time',
                  durationChoice,
                  dropConfirmState.newDateStr
                )}
                className="w-full text-left p-2.5 rounded-lg border border-[#E598B8]/30 bg-[#E598B8]/5 hover:bg-[#E598B8]/10 transition flex items-center gap-3 cursor-pointer"
              >
                <div className="w-5 h-5 rounded-full bg-[#E598B8]/20 flex items-center justify-center text-[#E598B8] shrink-0">
                  <Clock className="w-3 h-3" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-white block">Разовый перенос</span>
                  <span className="text-[8px] text-white/50 block">Только на предстоящий урок ({dropConfirmState.newDateStr}).</span>
                </div>
              </button>

              {/* Option B: Permanent */}
              <button
                onClick={() => handleSaveReschedule(
                  dropConfirmState.studentId,
                  dropConfirmState.originalSlot,
                  dropConfirmState.newDay,
                  dropConfirmState.newTime,
                  'permanent',
                  durationChoice,
                  dropConfirmState.newDateStr
                )}
                className="w-full text-left p-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.02] hover:bg-emerald-500/[0.05] transition flex items-center gap-3 cursor-pointer"
              >
                <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <Calendar className="w-3 h-3" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-white block">Постоянный перенос</span>
                  <span className="text-[8px] text-white/50 block font-light">Обновится регулярная сетка занятий на все недели.</span>
                </div>
              </button>
            </div>

            <div className="flex gap-2 pt-2 border-t border-white/5">
              <button
                onClick={() => setDropConfirmState(null)}
                className="flex-1 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white/50 hover:text-white border border-white/10 rounded-lg text-[10px] font-bold uppercase tracking-wider transition text-center cursor-pointer"
              >
                Отменить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW LESSON POPUP MODAL (Add custom student scheduled lesson into empty grid slot) */}
      {newLessonModalState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-fadeIn" onClick={() => setNewLessonModalState(null)}>
          <div 
            className="bg-[#12131a] w-full max-w-sm border border-white/10 shadow-2xl rounded-2xl overflow-hidden animate-slideUp text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-purple-950/30 to-[#F4B5CD]/10 border-b border-white/5 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-2xl select-none">➕</span>
                <div>
                  <h3 className="text-sm font-serif italic text-white font-bold">Добавить новый урок</h3>
                  <p className="text-[9px] text-[#F4B5CD] uppercase tracking-widest font-mono">
                    {newLessonModalState.day}, {newLessonModalState.time} ({newLessonModalState.dateStr})
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setNewLessonModalState(null)}
                className="p-1 border border-white/10 text-white/50 hover:text-white hover:bg-white/5 transition rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Step 1: Select Student */}
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-widest font-bold text-white/45">Выберите ученика</label>
                <select
                  value={newLessonModalState.studentId}
                  onChange={(e) => setNewLessonModalState({ ...newLessonModalState, studentId: e.target.value })}
                  className="w-full text-xs px-3 py-2.5 border border-white/10 bg-zinc-950 text-white focus:border-[#F4B5CD] focus:outline-none rounded-xl"
                >
                  <option value="">-- Выбрать из списка --</option>
                  {students.filter(s => s.isActive).map(s => (
                    <option key={s.id} value={s.id}>
                      {s.emoji} {s.name} ({s.subject})
                    </option>
                  ))}
                </select>
              </div>

              {/* Day & Time review inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-white/45">День недели</label>
                  <select
                    value={newLessonModalState.day}
                    onChange={(e) => setNewLessonModalState({ ...newLessonModalState, day: e.target.value })}
                    className="w-full text-xs px-3 py-2.5 border border-white/10 bg-zinc-950 text-white focus:border-[#F4B5CD] focus:outline-none rounded-xl font-mono text-center"
                  >
                    {daysOfWeek.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-white/45">Время</label>
                  <input
                    type="text"
                    value={newLessonModalState.time}
                    onChange={(e) => setNewLessonModalState({ ...newLessonModalState, time: e.target.value })}
                    className="w-full text-xs px-3 py-2.5 border border-white/10 bg-zinc-950 text-white focus:border-[#F4B5CD] focus:outline-none text-center rounded-xl font-mono"
                    placeholder="15:00"
                  />
                </div>
              </div>

              {/* Step 2: Duration Selector */}
              <div className="space-y-1.5">
                <span className="block text-[10px] uppercase tracking-widest font-bold text-white/45 font-mono">Длительность занятия</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewLessonModalState({ ...newLessonModalState, duration: 60 })}
                    className={`py-1.5 px-3 text-[10px] uppercase tracking-wider font-extrabold rounded-lg border transition duration-150 cursor-pointer ${
                      newLessonModalState.duration === 60
                        ? 'bg-[#F4B5CD]/10 text-[#F4B5CD] border-[#F4B5CD]/35 shadow-sm'
                        : 'bg-white/5 border border-transparent text-white/50 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    1 час (60 мин)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewLessonModalState({ ...newLessonModalState, duration: 90 })}
                    className={`py-1.5 px-3 text-[10px] uppercase tracking-wider font-extrabold rounded-lg border transition duration-150 cursor-pointer ${
                      newLessonModalState.duration === 90
                        ? 'bg-[#F4B5CD]/10 text-[#F4B5CD] border-[#F4B5CD]/35 shadow-sm'
                        : 'bg-white/5 border border-transparent text-white/50 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    1.5 часа (90 мин)
                  </button>
                </div>
              </div>

              {/* Step 3: Regularity / One-time or Weekly Selector */}
              <div className="space-y-1.5">
                <span className="block text-[10px] uppercase tracking-widest font-bold text-white/45 font-mono">Тип повторения</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewLessonModalState({ ...newLessonModalState, isOneTime: true })}
                    className={`p-2.5 text-left rounded-lg border transition-all duration-150 cursor-pointer flex flex-col gap-0.5 ${
                      newLessonModalState.isOneTime
                        ? 'border-[#E598B8]/35 bg-[#E598B8]/10 text-white'
                        : 'border-white/5 bg-zinc-900 text-white/40 hover:text-white hover:bg-zinc-800'
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 text-white">
                      Разовый
                    </span>
                    <span className="text-[8px] opacity-50">Только на эту дату ({newLessonModalState.dateStr})</span>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setNewLessonModalState({ ...newLessonModalState, isOneTime: false })}
                    className={`p-2.5 text-left rounded-lg border transition-all duration-150 cursor-pointer flex flex-col gap-0.5 ${
                      !newLessonModalState.isOneTime
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-white'
                        : 'border-white/5 bg-zinc-900 text-white/40 hover:text-white hover:bg-zinc-800'
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 text-white">
                      Регулярный
                    </span>
                    <span className="text-[8px] opacity-50 font-light font-mono">Каждую неделю по графику</span>
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-3 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setNewLessonModalState(null)}
                  className="flex-1 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white/50 hover:text-white border border-white/10 rounded-lg text-[9px] font-extrabold uppercase tracking-widest transition text-center font-mono cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleCreateNewLessonInGrid}
                  className="flex-1 py-1.5 bg-[#F4B5CD]/10 hover:bg-[#F4B5CD]/18 border border-[#F4B5CD]/30 text-[#F4B5CD] font-extrabold rounded-lg text-[9px] uppercase tracking-widest transition text-center cursor-pointer shadow-sm"
                >
                  Создать урок
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
