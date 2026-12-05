'use client'

import { useState, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { trackFormPhoneError, trackFormStart, trackFormSubmit } from '@/lib/gtag';
import { useUtmCapture } from '@/hooks/use-utm-capture';
import { isValidPhoneNumber } from '@/lib/contact';
import {
  getContactFormErrorMessage,
  submitContactForm,
} from '@/lib/contact-form';
import InquiryLayout from './inquiry/InquiryLayout';
import InquiryFormFields from './inquiry/InquiryFormFields';
import FormSuccess from './inquiry/FormSuccess';

const InquiryForm = () => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const utmParams = useUtmCapture();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const formStarted = useRef(false);

  const handleFormFocus = () => {
    if (formStarted.current) return;
    formStarted.current = true;
    trackFormStart();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPhoneError('');

    const formData = new FormData(e.currentTarget);
    const phone = String(formData.get('phone') ?? '').trim();

    if (!isValidPhoneNumber(phone)) {
      trackFormPhoneError();
      setPhoneError(t('homeowner.form.phoneError'));
      const phoneInput = e.currentTarget.elements.namedItem('phone');
      if (phoneInput instanceof HTMLInputElement) {
        phoneInput.focus();
      }
      return;
    }

    setIsSubmitting(true);

    try {
      await submitContactForm({
        formType: 'inquiry',
        locale: language,
        page: window.location.pathname,
        source: 'inquiry-form',
        fields: {
          email: String(formData.get('email') ?? '').trim(),
          phone,
          message: String(formData.get('message') ?? '').trim(),
        },
        utmParams,
      });
      setFormSuccess(true);
      trackFormSubmit({ email: String(formData.get('email') ?? ''), phone });
      toast({
        title: t('inquiry.form.success'),
        description: new Date().toLocaleTimeString()
      });
      // Tack-läget ligger kvar: försvinner det efter några sekunder hinner många
      // inte se att förfrågan gick iväg och skickar igen eller ringer i onödan.
    } catch (error) {
      console.error('Form submission error:', error);
      toast({
        title: t('inquiry.form.error') || 'Error',
        description: getContactFormErrorMessage(
          error instanceof Error ? error.message : undefined,
          language
        ),
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <InquiryLayout>
      {formSuccess ? (
        <FormSuccess />
      ) : (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          onFocus={handleFormFocus}
          className="space-y-7"
        >
          <InquiryFormFields
            isSubmitting={isSubmitting}
            phoneError={phoneError}
            onPhoneChange={() => setPhoneError('')}
          />
        </form>
      )}
    </InquiryLayout>
  );
};

export default InquiryForm;
