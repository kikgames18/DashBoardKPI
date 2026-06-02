import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileWarning,
  GraduationCap,
  HelpCircle,
  Mail,
  Phone,
  Search,
  ShieldQuestion,
  UserRound,
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';

type HelpTab = 'start' | 'guides' | 'terms' | 'faq' | 'issues' | 'contacts';

interface FaqItem {
  question: string;
  answer: string;
}

interface TermItem {
  term: string;
  description: string;
}

interface IssueItem {
  problem: string;
  reason: string;
  solution: string;
}

const quickStart = [
  'Создайте сотрудника, если в системе ещё нет исполнителей.',
  'Добавьте клиента в CRM или создайте заказ сразу с данными клиента.',
  'Оформите новый заказ и укажите устройство, проблему, приоритет и срок.',
  'При необходимости зарезервируйте запчасть на складе под конкретный заказ.',
  'Назначьте техника и переведите заказ в работу.',
  'После завершения ремонта обновите статус и проверьте аналитику.',
];

const guides = [
  {
    title: 'Как принять новый заказ',
    steps: [
      'Откройте раздел «Заказы».',
      'Нажмите «Новый заказ».',
      'Заполните клиента, устройство, описание проблемы и приоритет.',
      'При необходимости укажите SLA или плановую дату завершения.',
      'Сохраните заказ и проверьте, что он появился в общем списке.',
    ],
  },
  {
    title: 'Как назначить техника',
    steps: [
      'Откройте нужный заказ.',
      'Выберите сотрудника в поле назначения.',
      'Укажите актуальный статус и срок выполнения.',
      'Сохраните изменения и проверьте, что заказ появился у техника.',
    ],
  },
  {
    title: 'Как зарезервировать запчасть',
    steps: [
      'Перейдите в раздел «Склад и запчасти».',
      'Найдите нужную позицию в таблице.',
      'Нажмите кнопку резерва в колонке действий.',
      'Выберите заказ и количество.',
      'После сохранения проверьте блок резервов по заказам.',
    ],
  },
  {
    title: 'Как закрыть заказ',
    steps: [
      'Откройте заказ на редактирование.',
      'Проверьте, что все работы и списания завершены.',
      'Укажите финальную стоимость, если она отличается от предварительной.',
      'Переведите заказ в статус «Завершено».',
      'При необходимости запросите отзыв клиента.',
    ],
  },
  {
    title: 'Как подключить Google Sheets',
    steps: [
      'Создайте интеграцию типа «Google Sheets» в разделе «Интеграции и API».',
      'Настройте сопоставление полей в JSON-конфиге.',
      'Сохраните интеграцию — в таблице появится URL вебхука (скопируйте его).',
      'Откройте Google Sheets → Расширения → Apps Script.',
      'Вставьте код из инструкции и настройте триггер «При изменении».',
      'При добавлении новой строки в таблицу заказ будет создан автоматически.',
    ],
  },
];

const terms: TermItem[] = [
  {
    term: 'SLA',
    description:
      'Согласованный срок выполнения заказа. Используется для контроля дедлайнов и выявления риска просрочки.',
  },
  {
    term: 'Заказ под риском',
    description:
      'Заказ ещё не просрочен, но уже близок к нарушению SLA. Его стоит обработать в первую очередь.',
  },
  {
    term: 'Просроченный заказ',
    description: 'Заказ, по которому срок SLA уже нарушен.',
  },
  {
    term: 'Приоритет',
    description:
      'Важность заказа: низкий, обычный, высокий или срочный. Влияет на порядок обработки.',
  },
  {
    term: 'Статус заказа',
    description: 'Текущее состояние заказа: ожидает, в работе, завершено или отменено.',
  },
  {
    term: 'Этап ремонта',
    description:
      'Более детальный шаг жизненного цикла заказа: диагностика, ремонт, тестирование и т.д.',
  },
  {
    term: 'Резерв',
    description:
      'Запчасть временно закреплена за конкретным заказом и недоступна для других заказов.',
  },
  {
    term: 'Списание',
    description: 'Фиксация использования запчасти или её выбытия со склада.',
  },
  {
    term: 'CRM клиента',
    description: 'Карточка клиента с историей обращений, заказами, выручкой и заметками.',
  },
  {
    term: 'Выручка',
    description: 'Сумма денег по завершённым заказам за выбранный период.',
  },
  {
    term: 'План-факт',
    description:
      'Сравнение плановых и фактических показателей, например выручки или количества заказов.',
  },
  {
    term: 'KPI',
    description: 'Ключевые показатели эффективности: заказы, сроки, выручка и скорость выполнения.',
  },
  {
    term: 'Низкий остаток',
    description: 'Складская позиция, у которой доступное количество ниже минимального уровня.',
  },
  {
    term: 'Шаблон уведомления',
    description:
      'Заранее подготовленный текст сообщения клиенту или сотруднику для типовых событий.',
  },
  {
    term: 'Архивирование',
    description: 'Скрытие записи из активной работы без полного удаления из истории системы.',
  },
  {
    term: 'Средний рейтинг',
    description: 'Средняя оценка техника по отзывам клиентов за выбранный период.',
  },
  {
    term: 'Финальная стоимость',
    description:
      'Фактическая стоимость работ после завершения заказа, которая попадает в аналитику.',
  },
  {
    term: 'Интеграция',
    description:
      'Канал обмена данными с внешней системой: Webhook (HTTP-вызов на внешний URL), Google Sheets (автосоздание заказов из таблицы) или 1С.',
  },
  {
    term: 'Вебхук (Webhook)',
    description:
      'Автоматический HTTP-запрос к внешнему сервису при наступлении события (создание или обновление заказа).',
  },
  {
    term: 'Граница нормы',
    description:
      'Настраиваемый порог KPI: при его пересечении статус показателя меняется на «Риск». Для прямых метрик (выручка) — ниже % от плана, для обратных (время выполнения) — выше % от плана.',
  },
  {
    term: 'Граница риска',
    description:
      'Настраиваемый порог KPI: при его пересечении статус показателя меняется на «Критично». Более строгий порог, чем граница нормы.',
  },
  {
    term: 'Обратный показатель',
    description:
      'KPI, где меньшее значение — лучше. Например, среднее время выполнения заказа: чем быстрее, тем лучше. Для таких метрик пороги работают вверх от плана.',
  },
];

const faq: FaqItem[] = [
  {
    question: 'Как создать новый заказ?',
    answer:
      'Перейдите в раздел «Заказы», нажмите «Новый заказ», заполните обязательные поля и сохраните запись.',
  },
  {
    question: 'Почему я не вижу сотрудника в списке назначения?',
    answer:
      'Проверьте, что сотрудник создан и находится в активном статусе. Неактивные сотрудники обычно не участвуют в новых назначениях.',
  },
  {
    question: 'Как понять, что заказ скоро нарушит SLA?',
    answer:
      'На дашборде и в списке заказов такие записи помечаются как «Под риском». Это сигнал, что заказ нужно ускорить.',
  },
  {
    question: 'Можно ли удалить клиента или запчасть совсем?',
    answer:
      'Для рабочих данных лучше избегать жёсткого удаления. Если запись больше не нужна, её лучше скрыть из активной работы или отвязать от новых операций.',
  },
  {
    question: 'Что делать, если запчасти не хватает для резерва?',
    answer:
      'Проверьте доступное количество на складе. Если остатка недостаточно, сначала оформите приход или уменьшите количество в резерве.',
  },
  {
    question: 'Где смотреть историю изменений?',
    answer:
      'Для этого есть раздел «История изменений», где видно кто, что и когда изменял в системе.',
  },
  {
    question: 'Почему период в аналитике влияет на размеры графиков?',
    answer:
      'Для длинных периодов система агрегирует данные крупнее. Это помогает не перегружать экран слишком длинными списками и графиками.',
  },
  {
    question: 'Как настроить автоматическое создание заказов из Google Sheets?',
    answer:
      'В разделе «Интеграции и API» создайте интеграцию типа Google Sheets. Настройте field_mapping — какие колонки таблицы в какие поля заказа маппятся. После сохранения скопируйте URL вебхука, откройте Google Sheets → Расширения → Apps Script, вставьте код отправки POST на этот URL и настройте триггер «При изменении».',
  },
];

const issues: IssueItem[] = [
  {
    problem: 'HTTP error 401',
    reason: 'Истёк токен авторизации или пользователь не вошёл в систему.',
    solution: 'Перезайдите в систему и повторите действие.',
  },
  {
    problem: 'HTTP error 404',
    reason: 'Нужный маршрут ещё не существует на backend или сервер не был перезапущен.',
    solution:
      'Проверьте, что backend запущен на актуальном коде и нужный endpoint действительно существует.',
  },
  {
    problem: 'HTTP error 500',
    reason: 'Внутренняя ошибка сервера или проблема с базой данных.',
    solution:
      'Проверьте backend-лог и health-check базы. Если ошибка повторяется, передайте лог разработчику.',
  },
  {
    problem: 'Не создаётся заказ',
    reason:
      'Не заполнены обязательные поля: клиент, телефон, тип устройства или описание проблемы.',
    solution: 'Проверьте форму и заполните все обязательные поля.',
  },
  {
    problem: 'Белый экран',
    reason: 'Ошибка рендера на фронтенде или сломанный компонент после правки.',
    solution:
      'Обновите страницу через Ctrl+F5. Если проблема осталась, проверьте консоль браузера и передайте текст ошибки разработчику.',
  },
  {
    problem: 'Текст отображается нечитаемо',
    reason: 'Проблема с кодировкой файла после правок.',
    solution: 'Файл нужно пересохранить в UTF-8 и проверить тексты интерфейса.',
  },
  {
    problem: 'Резерв не создаётся',
    reason: 'Недостаточно доступного остатка или выбран неактивный заказ.',
    solution: 'Проверьте количество на складе и выберите активный заказ.',
  },
  {
    problem: 'Не удаётся сохранить клиента',
    reason: 'Некорректный телефон, пустое имя или ошибка сети.',
    solution: 'Проверьте обязательные поля и повторите сохранение.',
  },
];

export function HelpPage() {
  const [activeTab, setActiveTab] = useState<HelpTab>('start');
  const [search, setSearch] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  const tabs = [
    { id: 'start' as const, label: 'Быстрый старт', icon: GraduationCap },
    { id: 'guides' as const, label: 'Сценарии', icon: BookOpen },
    { id: 'terms' as const, label: 'Термины', icon: HelpCircle },
    { id: 'faq' as const, label: 'FAQ', icon: ShieldQuestion },
    { id: 'issues' as const, label: 'Ошибки и решения', icon: FileWarning },
    { id: 'contacts' as const, label: 'Контакты', icon: UserRound },
  ];

  const query = search.trim().toLowerCase();

  const filteredTerms = useMemo(
    () =>
      terms.filter((item) =>
        !query ? true : `${item.term} ${item.description}`.toLowerCase().includes(query),
      ),
    [query],
  );

  const filteredFaq = useMemo(
    () =>
      faq.filter((item) =>
        !query ? true : `${item.question} ${item.answer}`.toLowerCase().includes(query),
      ),
    [query],
  );

  const filteredIssues = useMemo(
    () =>
      issues.filter((item) =>
        !query
          ? true
          : `${item.problem} ${item.reason} ${item.solution}`.toLowerCase().includes(query),
      ),
    [query],
  );

  return (
    <div className="space-y-8 p-6">
      <section>
        <h1 className="ui-page-title">Справочный раздел</h1>
        <p className="ui-page-subtitle">
          Как пользоваться системой, что означают ключевые термины и что делать при частых ошибках.
        </p>
      </section>

      <GlassCard className="p-6 lg:p-8">
        <p className="ui-label">Центр помощи</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
          Быстрые подсказки, термины и решения в одном месте
        </h2>
        <p className="ui-helper mt-3 max-w-3xl">
          Раздел собран так, чтобы по нему можно было быстро сориентироваться в заказах, складе, CRM
          и аналитике без лишнего поиска по системе.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-3">
            <p className="ui-label">Блоков</p>
            <p className="mt-2 text-xl font-semibold text-[color:var(--text-primary)]">6</p>
          </div>
          <div className="rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-3">
            <p className="ui-label">Терминов</p>
            <p className="mt-2 text-xl font-semibold text-[color:var(--text-primary)]">
              {terms.length}
            </p>
          </div>
          <div className="rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-3">
            <p className="ui-label">Решений</p>
            <p className="mt-2 text-xl font-semibold text-[color:var(--text-primary)]">
              {issues.length}
            </p>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--text-secondary)]" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Поиск по справке"
              className="ui-input pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={activeTab === tab.id ? 'ui-chip-active' : 'ui-chip'}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </GlassCard>

      {activeTab === 'start' && (
        <GlassCard className="p-6">
          <h2 className="ui-section-title">Быстрый старт</h2>
          <div className="mt-5 grid gap-3">
            {quickStart.map((step, index) => (
              <div
                key={step}
                className="flex gap-4 rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-4"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                  {index + 1}
                </div>
                <p className="text-sm text-[color:var(--text-primary)]">{step}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {activeTab === 'guides' && (
        <div className="grid gap-4 xl:grid-cols-2">
          {guides.map((guide) => (
            <GlassCard key={guide.title} className="p-6">
              <h2 className="ui-section-title">{guide.title}</h2>
              <div className="mt-5 space-y-3">
                {guide.steps.map((step, index) => (
                  <div
                    key={step}
                    className="flex gap-3 rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-3"
                  >
                    <span className="text-sm font-semibold text-[color:var(--accent)]">
                      {index + 1}.
                    </span>
                    <p className="text-sm text-[color:var(--text-primary)]">{step}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {activeTab === 'terms' && (
        <GlassCard className="p-6">
          <h2 className="ui-section-title">Терминология</h2>
          <div className="mt-5 grid gap-3">
            {filteredTerms.map((item) => (
              <div
                key={item.term}
                className="rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-4"
              >
                <p className="font-medium text-[color:var(--text-primary)]">{item.term}</p>
                <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
                  {item.description}
                </p>
              </div>
            ))}
            {filteredTerms.length === 0 && (
              <div className="rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-6 text-sm text-[color:var(--text-secondary)]">
                По вашему запросу терминов не найдено.
              </div>
            )}
          </div>
        </GlassCard>
      )}

      {activeTab === 'faq' && (
        <GlassCard className="p-6">
          <h2 className="ui-section-title">Частые вопросы</h2>
          <div className="mt-5 space-y-3">
            {filteredFaq.map((item, index) => {
              const isOpen = expandedFaq === index;
              return (
                <div
                  key={item.question}
                  className="overflow-hidden rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)]"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedFaq(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left"
                  >
                    <span className="font-medium text-[color:var(--text-primary)]">
                      {item.question}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[color:var(--text-secondary)]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[color:var(--text-secondary)]" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="border-t border-[color:var(--border-soft)] px-4 py-4 text-sm text-[color:var(--text-secondary)]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}

            {filteredFaq.length === 0 && (
              <div className="rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-6 text-sm text-[color:var(--text-secondary)]">
                По вашему запросу вопросов не найдено.
              </div>
            )}
          </div>
        </GlassCard>
      )}

      {activeTab === 'issues' && (
        <div className="grid gap-4">
          {filteredIssues.map((item) => (
            <GlassCard key={item.problem} className="p-6">
              <h2 className="ui-section-title">{item.problem}</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-4">
                  <p className="ui-label">Почему это происходит</p>
                  <p className="mt-2 text-sm text-[color:var(--text-primary)]">{item.reason}</p>
                </div>
                <div className="rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-4">
                  <p className="ui-label">Что сделать</p>
                  <p className="mt-2 text-sm text-[color:var(--text-primary)]">{item.solution}</p>
                </div>
              </div>
            </GlassCard>
          ))}

          {filteredIssues.length === 0 && (
            <GlassCard className="p-6">
              <p className="text-sm text-[color:var(--text-secondary)]">
                По вашему запросу ошибок и решений не найдено.
              </p>
            </GlassCard>
          )}
        </div>
      )}

      {activeTab === 'contacts' && (
        <GlassCard className="p-6">
          <h2 className="ui-section-title">Контакты</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-4">
              <p className="ui-label">Разработчик</p>
              <p className="mt-2 text-lg font-semibold text-[color:var(--text-primary)]">
                Максимов Герман
              </p>
              <div className="mt-4 space-y-3 text-sm text-[color:var(--text-secondary)]">
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4" />
                  <span>+7 (900) 201-54-65</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4" />
                  <span>mr.ropap@yandex.ru</span>
                </div>
              </div>
            </div>

            <div className="rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-4">
              <p className="ui-label">Когда обращаться</p>
              <ul className="mt-3 space-y-2 text-sm text-[color:var(--text-secondary)]">
                <li>Если страница открывается с ошибкой или белым экраном.</li>
                <li>Если backend отвечает 500 или 404 после обновления проекта.</li>
                <li>Если текст в интерфейсе стал нечитаемым после правок.</li>
                <li>Если нужны доработки логики, интерфейса или базы данных.</li>
              </ul>
            </div>
          </div>
        </GlassCard>
      )}

      <div className="flex justify-end">
        <p className="text-xs text-[color:var(--text-muted)]">Версия 1.0.2, 2026 год</p>
      </div>
    </div>
  );
}
