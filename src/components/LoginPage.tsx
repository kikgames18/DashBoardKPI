import { useState } from 'react';
import { LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const { error: signInError } = await signIn(email, password);
        if (signInError) {
          setError(signInError.message);
        }
      } else {
        const { error: signUpError } = await signUp(email, password, fullName, phone);
        if (signUpError) {
          setError(signUpError.message);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[color:var(--bg-base)] px-4 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)] lg:grid-cols-[1.1fr_0.9fr]">
          <section className="relative hidden overflow-hidden border-r border-[color:var(--border-soft)] bg-[linear-gradient(160deg,rgba(15,23,42,0.98),rgba(30,41,59,0.94))] p-10 text-white lg:flex lg:flex-col lg:justify-between">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.2),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.16),transparent_28%)]" />
            <div className="relative z-10">
              <div className="inline-flex h-14 w-14 items-center justify-center overflow-hidden rounded-[18px] bg-white/10 ring-1 ring-white/20 backdrop-blur">
                <img src="/android-chrome-192x192.png" alt="KPI" className="h-10 w-10" />
              </div>
              <h1 className="mt-8 max-w-md text-4xl font-semibold tracking-tight">
                KPI-дашборд сервисного центра
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-6 text-slate-300">
                Заказы, клиенты, сотрудники, склад и KPI-метрики — вся операционная картина в
                реальном времени.
              </p>
            </div>

            <div className="relative z-10 rounded-[24px] border border-white/10 bg-white/6 p-6 backdrop-blur">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-300">
                Быстрый старт
              </p>
              <p className="mt-3 text-lg font-semibold text-white">Вход в дашборд</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Заполните данные для входа — и вся аналитика, заказы и склад будут доступны в одном
                дашборде.
              </p>
            </div>
          </section>

          <section className="p-6 sm:p-8 lg:p-10">
            <div className="mx-auto max-w-md">
              <div className="mb-8">
                <p className="ui-label">Вход в систему</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[color:var(--text-primary)]">
                  Дашборд KPI
                </h2>
                <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
                  Авторизуйтесь, чтобы продолжить работу с заказами, клиентами и складом.
                </p>
              </div>

              <div className="mb-6 grid grid-cols-2 gap-2 rounded-[18px] bg-[color:var(--bg-muted)] p-1">
                <button
                  type="button"
                  onClick={() => setIsLogin(true)}
                  className={`rounded-[14px] px-4 py-2.5 text-sm font-medium transition ${
                    isLogin
                      ? 'bg-[color:var(--bg-surface)] text-[color:var(--text-primary)] shadow-[var(--shadow-soft)]'
                      : 'text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]'
                  }`}
                >
                  Вход
                </button>
                <button
                  type="button"
                  onClick={() => setIsLogin(false)}
                  className={`rounded-[14px] px-4 py-2.5 text-sm font-medium transition ${
                    !isLogin
                      ? 'bg-[color:var(--bg-surface)] text-[color:var(--text-primary)] shadow-[var(--shadow-soft)]'
                      : 'text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]'
                  }`}
                >
                  Регистрация
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {!isLogin && (
                  <div>
                    <label htmlFor="fullName" className="ui-label">
                      Полное имя
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      className="ui-input mt-2"
                      placeholder="Иван Петров"
                      required
                    />
                  </div>
                )}

                {!isLogin && (
                  <div>
                    <label htmlFor="phone" className="ui-label">
                      Телефон (для привязки заказов)
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      className="ui-input mt-2"
                      placeholder="+7 (999) 123-45-67"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="ui-label">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="ui-input mt-2"
                    placeholder="admin@service.ru"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="password" className="ui-label">
                    Пароль
                  </label>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="ui-input mt-2"
                    placeholder="Минимум 6 символов"
                    required
                    minLength={6}
                  />
                </div>

                {error && (
                  <div className="rounded-[18px] border border-[color:rgba(239,68,68,0.22)] bg-[color:rgba(239,68,68,0.08)] px-4 py-3 text-sm text-[color:var(--danger)]">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[16px] bg-[color:var(--accent)] px-5 py-3 text-sm font-semibold text-white shadow-[var(--shadow-soft)] transition hover:bg-[color:var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/50 border-t-white" />
                  ) : isLogin ? (
                    <>
                      <LogIn className="h-5 w-5" />
                      Войти
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-5 w-5" />
                      Зарегистрироваться
                    </>
                  )}
                </button>
              </form>

              {isLogin && (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      alert('Для восстановления пароля обратитесь к администратору системы.');
                    }}
                    className="text-sm font-medium text-[color:var(--accent)] transition hover:text-[color:var(--accent-strong)]"
                  >
                    Забыли пароль?
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
