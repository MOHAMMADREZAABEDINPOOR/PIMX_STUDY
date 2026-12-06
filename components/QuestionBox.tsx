'use client';

import { useState } from 'react';
import { CircleHelp, Check, Send } from 'lucide-react';
import { Questionnaire } from '@animate-ui/react/primitives/questionnaire';
import type { Clarification } from '@/lib/agents';
import type { Language } from '@/lib/types';

export function QuestionBox({
  data,
  language,
  onAnswer,
  answered,
  disabled,
}: {
  data: Clarification;
  language: Language;
  onAnswer: (text: string) => void;
  answered?: string;
  disabled: boolean;
}) {
  const [draft, setDraft] = useState('');
  const fa = language === 'fa';

  const items = [
    {
      name: 'clarification',
      required: true,
      disabled,
      choices: data.options.map((opt) => ({ value: opt })),
    },
  ] as const;

  return (
    <Questionnaire.Root
      items={items}
      shortcuts="numbers"
      className="agent-question"
      aria-label={fa ? 'سؤال تکمیلی' : 'Clarifying question'}
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled && !answered && draft.trim()) {
          onAnswer(draft.trim());
          setDraft('');
        }
      }}
    >
      <div className="agent-question-label">
        <CircleHelp size={16} aria-hidden className="text-[var(--accent)]" />
        <span>{fa ? 'نیاز به تأیید یا انتخاب شما' : 'Needs your confirmation'}</span>
      </div>

      <Questionnaire.Item name="clarification" className="border-0 p-0 m-0 min-w-0">
        <Questionnaire.Title
          dir="auto"
          className="mb-3 block text-sm font-semibold leading-relaxed text-[var(--text-primary)]"
        >
          {data.question}
        </Questionnaire.Title>

        {answered ? (
          <div className="agent-question-answer" dir="auto">
            <Check size={16} aria-hidden className="shrink-0 text-[var(--success)]" />
            <span>{answered}</span>
          </div>
        ) : (
          !disabled && (
            <>
              {data.options.length > 0 && (
                <Questionnaire.Choices className="agent-question-options">
                  {data.options.map((option, idx) => (
                    <Questionnaire.Choice
                      key={option}
                      value={option}
                      checked={false}
                      onChange={() => onAnswer(option)}
                      className="group cursor-pointer"
                    >
                      <Questionnaire.ChoiceInput className="sr-only" />
                      <Questionnaire.ChoiceShortcut className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--accent)]">
                        {fa ? (idx + 1).toLocaleString('fa-IR') : idx + 1}
                      </Questionnaire.ChoiceShortcut>
                      <Questionnaire.ChoiceLabel dir="auto" className="flex-1 text-start">
                        {option}
                      </Questionnaire.ChoiceLabel>
                    </Questionnaire.Choice>
                  ))}
                </Questionnaire.Choices>
              )}

              <div className="agent-question-input">
                <Questionnaire.Input
                  dir="auto"
                  type="text"
                  value={draft}
                  maxLength={1500}
                  onChange={(event) => setDraft(event.target.value)}
                  aria-label={fa ? 'پاسخ آزاد' : 'Your answer'}
                  placeholder={fa ? 'یا پاسخ دقیق خودت را اینجا بنویس…' : 'Or write your own answer…'}
                />
                <Questionnaire.Submit
                  type="submit"
                  disabled={!draft.trim()}
                  className="inline-flex items-center gap-1.5"
                >
                  <Send size={14} aria-hidden />
                  <span>{fa ? 'ارسال' : 'Send'}</span>
                </Questionnaire.Submit>
              </div>
            </>
          )
        )}
      </Questionnaire.Item>
    </Questionnaire.Root>
  );
}
