import React from 'react';
import type { LessonPlan, LessonPlan1001, LessonPlan5512, Activity1001, Activity5512 } from '../types';
import { DownloadIcon, RobotIcon } from './icons';
import { useI18n } from '../contexts/I18nContext';

interface LessonPlanDisplayProps {
  lessonPlan: LessonPlan[] | null;
  isLoading: boolean;
  error: string | null;
  onDownload: () => void;
}

const ActivityTable1001: React.FC<{ activities: Activity1001[], t: (key: string) => string }> = ({ activities, t }) => {
  return (
    <table className="min-w-full border-collapse border border-gray-400">
      <thead className="bg-gray-100">
        <tr>
          <th className="font-bold border border-gray-300 p-4 text-left">{t('teacherActivityHeader')}</th>
          <th className="font-bold border border-gray-300 p-4 text-left">{t('studentActivityHeader')}</th>
        </tr>
      </thead>
      <tbody>
        {activities.map((activity, index) => (
          <React.Fragment key={index}>
            <tr className="bg-gray-50">
               <td colSpan={2} className="border border-gray-300 p-4">
                <p className="font-bold">{activity.activityName}</p>
                <p className="italic mt-1"><b>{t('objective')}</b> {activity.objective}</p>
              </td>
            </tr>
            <tr>
                <td className="border border-gray-300 p-4 align-top whitespace-pre-wrap">
                    <p className="font-bold">{t('teachingMethod')}</p>
                    {activity.teacherActivity}
                </td>
                <td className="border border-gray-300 p-4 align-top whitespace-pre-wrap">
                    {activity.studentActivity}
                </td>
            </tr>
          </React.Fragment>
        ))}
      </tbody>
    </table>
  );
};

const LessonPlanDisplay1001: React.FC<{ plans: LessonPlan1001[], t: (key: string) => string }> = ({ plans, t }) => (
  <>
    {plans.map((plan, index) => (
      <div key={index} className="prose prose-sm max-w-none font-times text-[13pt] leading-relaxed text-justify mb-12 last:mb-0 border-b-2 border-gray-200 pb-8 last:border-b-0 last:pb-0">
        <h1 className="text-center font-bold">{t('lessonPlanTitle')} ({t('period')} {index + 1})</h1>
        <p className="text-center"><b>{t('subject')}:</b> {plan.subject}; <b>{t('grade')}:</b> {plan.grade}</p>
        <p className="text-center"><b>{t('lessonTitleLabel')}:</b> {plan.lessonTitle}; <b>{t('periods')}:</b> {plan.periods}</p>
        <p className="text-center"><b>{t('executionTime')}:</b> {plan.executionTime}</p>
        
        <h2 className="font-bold">{t('requiredOutcomes')}</h2>
        <p><b>{t('generalCompetencies')}</b> {plan.requiredOutcomes.generalCompetencies}</p>
        <p><b>{t('specificCompetencies')}</b> {plan.requiredOutcomes.specificCompetencies}</p>
        <p><b>{t('qualities')}</b> {plan.requiredOutcomes.qualities}</p>
        <p><b>{t('integratedContent')}</b> {plan.requiredOutcomes.integratedContent}</p>
        {plan.requiredOutcomes.digitalCompetencies && plan.requiredOutcomes.digitalCompetencies !== 'Không áp dụng.' && (
          <p><b>{t('digitalCompetenciesLabel')}</b> {plan.requiredOutcomes.digitalCompetencies}</p>
        )}


        <h2 className="font-bold">{t('teachingAids')}</h2>
        <p><b>{t('teacherAids')}</b> {plan.teachingAids.teacher}</p>
        <p><b>{t('studentAids')}</b> {plan.teachingAids.student}</p>

        <h2 className="font-bold">{t('teachingActivities')}</h2>
        <ActivityTable1001 activities={plan.teachingActivities} t={t} />
        
        <h2 className="font-bold">{t('postLessonAdjustments')}</h2>
        <div className="space-y-6 mt-4">
          <div className="border-b-2 border-dotted border-gray-600"></div>
          <div className="border-b-2 border-dotted border-gray-600"></div>
          <div className="border-b-2 border-dotted border-gray-600"></div>
        </div>
      </div>
    ))}
  </>
);


const ActivityDisplay5512: React.FC<{ activity: Activity5512, t: (key: string) => string }> = ({ activity, t }) => {
  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden mb-6 not-prose">
      <h3 className="bg-gray-100 px-4 py-3 font-bold text-gray-800 text-[13pt] font-times">{activity.activityName}</h3>
      <div className="p-4 space-y-3 font-times text-[13pt] text-justify">
        <p className="whitespace-pre-wrap"><b>{t('objective')}</b> {activity.objective}</p>
        <p className="whitespace-pre-wrap"><b>{t('content')}</b> {activity.content}</p>
        <p className="whitespace-pre-wrap"><b>{t('product')}</b> {activity.product}</p>
        <p className="whitespace-pre-wrap"><b>{t('implementation')}</b> {activity.implementation}</p>
      </div>
    </div>
  );
};


const LessonPlanDisplay5512: React.FC<{ plans: LessonPlan5512[], t: (key: string) => string }> = ({ plans, t }) => (
  <>
    {plans.map((plan, index) => (
      <div key={index} className="prose prose-sm max-w-none font-times text-[13pt] leading-relaxed text-justify mb-12 last:mb-0 border-b-2 border-gray-200 pb-8 last:border-b-0 last:pb-0">
        <h1 className="text-center font-bold">{t('lessonPlanTitle')} ({t('period')} {index + 1})</h1>
        <div className="flex justify-between items-start not-prose my-4">
            <div>
              <p className="font-times text-[13pt]"><b>{t('school')}:</b> {plan.school}</p>
              <p className="font-times text-[13pt]"><b>{t('department')}:</b> {plan.department}</p>
            </div>
            <div>
              <p className="font-times text-[13pt]"><b>{t('teacherName')}:</b> {plan.teacherName}</p>
            </div>
        </div>
        <hr className="my-4"/>
        <p className="text-center"><b>{t('lessonTitleLabel')}:</b> {plan.lessonTitle}</p>
        <p className="text-center"><b>{t('subject')}:</b> {plan.subject}; <b>{t('grade')}:</b> {plan.grade}</p>
        <p className="text-center"><b>{t('executionTime')}:</b> {plan.periods} {t('period').toLowerCase()}</p>
        
        <h2 className="font-bold">{t('objectives')}</h2>
        <p className="indent-8"><b>{t('knowledge')}:</b> {plan.objectives.knowledge}</p>
        <p className="indent-8"><b>{t('skills')}:</b> {plan.objectives.skills}</p>
        <p className="indent-8"><b>{t('qualities')}:</b> {plan.objectives.qualities}</p>
        {plan.objectives.digitalCompetencies && plan.objectives.digitalCompetencies !== 'Không áp dụng.' && (
          <p className="indent-8"><b>{t('digitalCompetenciesLabel')}</b> {plan.objectives.digitalCompetencies}</p>
        )}

        <h2 className="font-bold">{t('teachingAidsAndMaterials')}</h2>
        {plan.teachingAidsAndMaterials.split('\n').filter(line => line.trim() !== '').map((line, i) => (
          <p key={`aid-${i}`} className="indent-8">{line}</p>
        ))}

        <h2 className="font-bold">{t('teachingProcess')}</h2>
        <div>
            {plan.teachingProcess.map((activity, actIndex) => (
                <ActivityDisplay5512 key={actIndex} activity={activity} t={t} />
            ))}
        </div>
      </div>
    ))}
  </>
);

const ErrorMessageWithLink: React.FC<{ message: string }> = ({ message }) => {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = message.split(urlRegex);

  return (
    <div className="text-base text-center whitespace-pre-line">
      {parts.map((part, index) => {
        if (part.match(urlRegex)) {
          return (
            <a href={part} key={index} className="text-blue-500 underline hover:text-blue-700" target="_blank" rel="noopener noreferrer">
              {part}
            </a>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </div>
  );
};


export const LessonPlanDisplay: React.FC<LessonPlanDisplayProps> = ({ lessonPlan, isLoading, error, onDownload }) => {
  const { t } = useI18n();
  
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center">
          <svg className="animate-spin h-12 w-12 text-indigo-600 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-lg font-semibold">{t('loadingMessage')}</p>
          <p className="text-gray-500">{t('loadingSubMessage')}</p>
        </div>
      );
    }
    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center text-red-600">
           <p className="text-lg font-semibold mb-2">{t('errorMessage')}</p>
           <ErrorMessageWithLink message={error} />
        </div>
      );
    }
    if (!lessonPlan || lessonPlan.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
          <RobotIcon />
          <h3 className="mt-2 text-lg font-medium text-gray-900">{t('emptyStateTitle')}</h3>
          <p className="mt-1 text-sm text-gray-500">{t('emptyStateSubtitle')}</p>
        </div>
      );
    }

    const template = lessonPlan[0].template;

    return (
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">{t('previewTitle')}</h2>
          <button onClick={onDownload} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
            <DownloadIcon />
            <span className="ml-2">{t('downloadButton')}</span>
          </button>
        </div>
        {template === 'cv5512' 
          ? <LessonPlanDisplay5512 plans={lessonPlan as LessonPlan5512[]} t={t} /> 
          : <LessonPlanDisplay1001 plans={lessonPlan as LessonPlan1001[]} t={t} />
        }
      </div>
    );
  };

  return <div className="h-full">{renderContent()}</div>;
};