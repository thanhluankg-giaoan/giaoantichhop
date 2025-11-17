import React, { useState, useCallback, useEffect } from 'react';
import { LessonPlanForm } from './components/LessonPlanForm';
import { LessonPlanDisplay } from './components/LessonPlanDisplay';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { useI18n } from './contexts/I18nContext';
import { LessonPlan, LessonPlanInput, FileWithPreview } from './types';
import { generateLessonPlan } from './services/geminiService';
import { exportToDocx } from './utils/docxGenerator';
import { RobotIcon, KeyIcon } from './components/icons';
import { Auth } from './components/Auth';

export default function App() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [lessonPlan, setLessonPlan] = useState<LessonPlan[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t, locale } = useI18n();

  useEffect(() => {
    const storedKey = localStorage.getItem('gemini-api-key');
    if (storedKey) {
      setApiKey(storedKey);
    }
  }, []);

  const handleKeySubmit = (key: string) => {
    localStorage.setItem('gemini-api-key', key);
    setApiKey(key);
    setAuthError(null); // Clear previous auth errors on new submission
  };

  const handleKeyChange = () => {
    localStorage.removeItem('gemini-api-key');
    setApiKey(null);
  };

  const handleGeneratePlan = useCallback(async (data: LessonPlanInput, files: FileWithPreview[]) => {
    if (!apiKey) {
      setError(t('apiKeyMissingError')); // Should not happen if UI is correct
      return;
    }
    setIsLoading(true);
    setError(null);
    setLessonPlan(null);
    setAuthError(null);

    try {
      const result = await generateLessonPlan(data, files, locale, apiKey);
      setLessonPlan(result);
    } catch (err) {
      console.error(err);
      if (err instanceof Error) {
        if (err.message.includes('API_KEY_INVALID')) {
          setAuthError(t('invalidApiKeyError'));
          handleKeyChange();
        } else {
          setError(err.message);
        }
      } else {
        setError(t('unexpectedError'));
      }
    } finally {
      setIsLoading(false);
    }
  }, [apiKey, locale, t]);

  const handleReset = useCallback(() => {
    setLessonPlan(null);
    setError(null);
  }, []);
  
  const handleDownload = useCallback(async () => {
    if (lessonPlan) {
      await exportToDocx(lessonPlan, t);
    }
  }, [lessonPlan, t]);

  if (!apiKey) {
    return <Auth onSubmit={handleKeySubmit} error={authError} />;
  }
  
  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 grid grid-cols-3 items-center">
           <div /> {/* Left empty cell for spacing */}
           <div className="text-center col-span-1">
            <h1 className="text-3xl font-bold text-blue-600 leading-tight flex items-center justify-center">
              <RobotIcon className="w-8 h-8 mr-3" />
              <span>{t('headerTitle')}</span>
            </h1>
            <p className="text-base text-gray-900 mt-1 font-bold whitespace-pre-line">{t('headerSubtitle')}</p>
          </div>
          <div className="flex items-center space-x-4 justify-self-end">
             <button
                onClick={handleKeyChange}
                className="flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                title={t('changeApiKeyButton')}
              >
                <KeyIcon className="w-4 h-4 mr-2" />
                {t('changeApiKeyButton')}
            </button>
            <LanguageSwitcher />
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 lg:sticky lg:top-24 self-start">
            <LessonPlanForm onSubmit={handleGeneratePlan} isLoading={isLoading} onReset={handleReset} />
          </div>
          <div className="lg:col-span-7 bg-white p-6 rounded-lg shadow-md min-h-[600px]">
            <LessonPlanDisplay
              lessonPlan={lessonPlan}
              isLoading={isLoading}
              error={error}
              onDownload={handleDownload}
            />
          </div>
        </div>
      </main>
       <footer className="text-center py-4 text-sm text-gray-500">
        <p>{t('footerText')}</p>
      </footer>
    </div>
  );
}