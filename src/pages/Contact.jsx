import { useId, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Check, CheckCircle2, Copy, Mail, Send } from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { Button } from '../components/ui/Button';
import { Reveal } from '../components/ui/Reveal';
import { PatternBackdrop } from '../components/ui/PatternBackdrop';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Toast } from '../components/ui/Toast';
import { SITE_CONFIG } from '../config/site';
import { useSiteData } from '../context/SiteDataContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { cn } from '../lib/cn';

const INITIAL_ERRORS = { name: '', email: '', subject: '', message: '' };

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export default function Contact() {
  const { data } = useSiteData();
  const contactContent = data.contact;
  const officialEmail = data.site.email || SITE_CONFIG.email;

  usePageMeta({
    title: 'Contact Us',
    description: contactContent.subtitle,
    path: '/contact',
  });

  const [searchParams] = useSearchParams();
  const isJoinIntent = searchParams.get('subject') === 'join';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: isJoinIntent ? contactContent.joinSubjectPreset : '',
    message: '',
    website: '',
  });
  const [prevJoinIntent, setPrevJoinIntent] = useState(isJoinIntent);

  if (isJoinIntent !== prevJoinIntent) {
    setPrevJoinIntent(isJoinIntent);
    if (isJoinIntent && !formData.subject) {
      setFormData((prev) => ({
        ...prev,
        subject: contactContent.joinSubjectPreset,
      }));
    }
  }

  const [errors, setErrors] = useState(INITIAL_ERRORS);
  const [status, setStatus] = useState({ type: 'idle', text: '' });
  const [copied, setCopied] = useState(false);

  const nameId = useId();
  const emailId = useId();
  const subjectId = useId();
  const messageId = useId();
  const honeypotId = useId();

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(officialEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      const input = document.createElement('input');
      input.value = officialEmail;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const validate = () => {
    const nextErrors = { ...INITIAL_ERRORS };
    if (!formData.name.trim()) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (!formData.email.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!validateEmail(formData.email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!formData.subject.trim()) {
      nextErrors.subject = 'Please enter a subject.';
    }
    if (!formData.message.trim() || formData.message.trim().length < 10) {
      nextErrors.message = 'Please enter a message (at least 10 characters).';
    }

    setErrors(nextErrors);
    return !Object.values(nextErrors).some(Boolean);
  };

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (status.type !== 'idle') {
      setStatus({ type: 'idle', text: '' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.website.trim()) {
      setStatus({
        type: 'success',
        text: contactContent.form.endpointSuccessMessage,
      });
      return;
    }

    if (!validate()) return;

    if (SITE_CONFIG.formEndpoint) {
      setStatus({ type: 'submitting', text: '' });
      try {
        const res = await fetch(SITE_CONFIG.formEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            name: formData.name.trim(),
            email: formData.email.trim(),
            subject: formData.subject.trim(),
            message: formData.message.trim(),
          }),
        });

        if (!res.ok) {
          throw new Error('Submission failed');
        }

        setStatus({
          type: 'success',
          text: contactContent.form.endpointSuccessMessage,
        });
        setFormData({
          name: '',
          email: '',
          subject: '',
          message: '',
          website: '',
        });
      } catch {
        setStatus({
          type: 'error',
          text: contactContent.form.endpointErrorMessage,
        });
      }
      return;
    }

    const mailtoSubject = encodeURIComponent(formData.subject.trim());
    const mailtoBody = encodeURIComponent(
      `Name: ${formData.name.trim()}\nEmail: ${formData.email.trim()}\n\n${formData.message.trim()}`
    );
    const mailtoUrl = `mailto:${officialEmail}?subject=${mailtoSubject}&body=${mailtoBody}`;

    setStatus({
      type: 'success',
      text: contactContent.form.mailtoFallbackNotice,
    });

    const link = document.createElement('a');
    link.href = mailtoUrl;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const inputBaseClass =
    'mt-2 block w-full rounded-md border bg-white px-4 py-2.5 text-sm md:text-base text-navy placeholder:text-slate-muted/60 transition-colors focus:outline-none focus:ring-2';

  return (
    <PageTransition>
      {/* Page Header in Midnight Navy */}
      <section className="relative overflow-hidden border-b border-navy/15 bg-navy py-14 md:py-20 text-white">
        <PatternBackdrop className="text-white" opacityClass="opacity-[0.055]" />
        <div className="container-site relative z-10">
          <SectionHeading
            as="h1"
            eyebrow={contactContent.kicker}
            title={contactContent.heading}
            subtitle={contactContent.subtitle}
            dark
          />
        </div>
      </section>

      {/* Form & Direct Correspondence on Light Cream */}
      <section className="section-pad bg-cream">
        <div className="container-site">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Simple Contact Form */}
            <Reveal className="lg:col-span-7">
              <div className="rounded-lg border border-border bg-ivory p-6 sm:p-8 md:p-10 shadow-subtle">
                <h2 className="font-display text-2xl font-bold text-navy">
                  {contactContent.form.title}
                </h2>

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-6 space-y-5"
                >
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor={honeypotId}>Website</label>
                    <input
                      id={honeypotId}
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={formData.website}
                      onChange={handleChange('website')}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={nameId}
                      className="block text-sm font-semibold text-navy"
                    >
                      Full Name <span className="text-slate-muted">*</span>
                    </label>
                    <input
                      id={nameId}
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? `${nameId}-error` : undefined}
                      value={formData.name}
                      onChange={handleChange('name')}
                      placeholder="Enter your full name"
                      className={cn(
                        inputBaseClass,
                        errors.name
                          ? 'border-red-600 focus:border-red-600 focus:ring-red-200'
                          : 'border-border-strong focus:border-navy focus:ring-saffron/30'
                      )}
                    />
                    {errors.name && (
                      <p
                        id={`${nameId}-error`}
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-red-700"
                      >
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={emailId}
                      className="block text-sm font-semibold text-navy"
                    >
                      Email Address <span className="text-slate-muted">*</span>
                    </label>
                    <input
                      id={emailId}
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? `${emailId}-error` : undefined}
                      value={formData.email}
                      onChange={handleChange('email')}
                      placeholder="you@example.com"
                      className={cn(
                        inputBaseClass,
                        errors.email
                          ? 'border-red-600 focus:border-red-600 focus:ring-red-200'
                          : 'border-border-strong focus:border-navy focus:ring-saffron/30'
                      )}
                    />
                    {errors.email && (
                      <p
                        id={`${emailId}-error`}
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-red-700"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={subjectId}
                      className="block text-sm font-semibold text-navy"
                    >
                      Subject <span className="text-slate-muted">*</span>
                    </label>
                    <input
                      id={subjectId}
                      name="subject"
                      type="text"
                      required
                      aria-invalid={Boolean(errors.subject)}
                      aria-describedby={
                        errors.subject ? `${subjectId}-error` : undefined
                      }
                      value={formData.subject}
                      onChange={handleChange('subject')}
                      placeholder="Topic of your inquiry"
                      className={cn(
                        inputBaseClass,
                        errors.subject
                          ? 'border-red-600 focus:border-red-600 focus:ring-red-200'
                          : 'border-border-strong focus:border-navy focus:ring-saffron/30'
                      )}
                    />
                    {errors.subject && (
                      <p
                        id={`${subjectId}-error`}
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-red-700"
                      >
                        {errors.subject}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={messageId}
                      className="block text-sm font-semibold text-navy"
                    >
                      Message <span className="text-slate-muted">*</span>
                    </label>
                    <textarea
                      id={messageId}
                      name="message"
                      rows={5}
                      required
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={
                        errors.message ? `${messageId}-error` : undefined
                      }
                      value={formData.message}
                      onChange={handleChange('message')}
                      placeholder="Write your message here..."
                      className={cn(
                        inputBaseClass,
                        'resize-y min-h-[132px]',
                        errors.message
                          ? 'border-red-600 focus:border-red-600 focus:ring-red-200'
                          : 'border-border-strong focus:border-navy focus:ring-saffron/30'
                      )}
                    />
                    {errors.message && (
                      <p
                        id={`${messageId}-error`}
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-red-700"
                      >
                        {errors.message}
                      </p>
                    )}
                  </div>

                  {status.type === 'success' && (
                    <div
                      role="status"
                      className="flex items-start gap-3 rounded-md border border-green/30 bg-green/10 p-4 text-sm text-navy"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-green"
                        aria-hidden="true"
                      />
                      <p>{status.text}</p>
                    </div>
                  )}

                  {status.type === 'error' && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-900"
                    >
                      <AlertCircle
                        className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                        aria-hidden="true"
                      />
                      <p>{status.text}</p>
                    </div>
                  )}

                  <div className="pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={status.type === 'submitting'}
                      className="w-full sm:w-auto"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {status.type === 'submitting'
                            ? contactContent.form.submittingLabel
                            : contactContent.form.submitLabel}
                        </span>
                      </span>
                    </Button>
                  </div>
                </form>
              </div>
            </Reveal>

            {/* Right: Contact Information & Email Button */}
            <Reveal delay={0.08} className="lg:col-span-5">
              <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-lg border border-navy/15 bg-navy p-8 md:p-10 text-white">
                <PatternBackdrop className="text-white" opacityClass="opacity-[0.055]" />
                <div className="relative z-10">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-saffron">
                    {contactContent.emailCard.kicker}
                  </p>

                  <h2 className="mt-3 font-display text-2xl font-bold text-white">
                    {contactContent.emailCard.title}
                  </h2>

                  <p className="mt-3 text-sm md:text-base leading-relaxed text-white/80">
                    {contactContent.emailCard.description}
                  </p>

                  <div className="mt-8 rounded-md border border-white/15 bg-white/5 p-5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/70">
                      <Mail className="h-4 w-4 text-saffron" aria-hidden="true" />
                      <span>Official Email</span>
                    </div>
                    <a
                      href={`mailto:${officialEmail}`}
                      className="mt-2 block font-display text-lg font-bold text-white break-all hover:text-saffron transition-colors"
                    >
                      {officialEmail}
                    </a>
                  </div>
                </div>

                <div className="relative z-10 mt-8 flex flex-wrap gap-3">
                  <Button
                    href={`mailto:${officialEmail}`}
                    variant="accent"
                    size="md"
                    withArrow
                  >
                    {contactContent.emailCard.mailtoLabel}
                  </Button>

                  <Button
                    type="button"
                    variant="outline-light"
                    size="md"
                    onClick={handleCopyEmail}
                  >
                    <span className="inline-flex items-center gap-2">
                      {copied ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>
                        {copied ? 'Copied' : contactContent.emailCard.copyLabel}
                      </span>
                    </span>
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <Toast
        message={contactContent.emailCard.copiedToast}
        visible={copied}
        onDismiss={() => setCopied(false)}
      />
    </PageTransition>
  );
}
