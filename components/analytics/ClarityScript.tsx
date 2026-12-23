import React from 'react';

import { CLARITY_PROJECT_ID } from '@/lib/env';

const DEFAULT_PROJECT_ID = 'zxidev2upb';

export default function ClarityScript() {
  const projectId = (CLARITY_PROJECT_ID || DEFAULT_PROJECT_ID).trim();
  if (!/^[a-z0-9]{1,32}$/.test(projectId)) return null;

  return (
    <script
      type='text/javascript'
      dangerouslySetInnerHTML={{
        __html: `(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "${projectId}");`,
      }}
    />
  );
}
