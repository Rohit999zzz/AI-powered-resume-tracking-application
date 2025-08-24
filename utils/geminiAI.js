const axios = require('axios');

const analyzeResumeMatch = async (resumeText, jobDescription) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY environment variable is not set');
      return {
        matchScore: 0,
        missingKeywords: ['ERROR: Gemini API key not configured'],
        suggestions: ['Please contact support to enable AI analysis']
      };
    }

    const prompt = `Analyze the following resume and job description. Return ONLY JSON with fields:\n{\n  "matchScore": 0-100,\n  "missingKeywords": [],\n  "suggestions": []\n}\nRESUME:\n${resumeText}\n\nJOB DESCRIPTION:\n${jobDescription}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;

    const response = await axios.post(
      url,
      {
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }]
          }
        ]
      },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    let analysisText = response?.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    analysisText = analysisText.trim();
    if (analysisText.startsWith('```')) {
      analysisText = analysisText.replace(/^```[a-zA-Z]*\n?/, '').replace(/```\s*$/, '');
    }
    const parsed = JSON.parse(analysisText);
    return {
      matchScore: Math.max(0, Math.min(100, Number(parsed.matchScore) || 0)),
      missingKeywords: Array.isArray(parsed.missingKeywords) ? parsed.missingKeywords : [],
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : []
    };
  } catch (error) {
    console.error('Gemini AI analysis error:', error?.response?.data || error?.message || error);
    return {
      matchScore: 0,
      missingKeywords: ['ERROR: AI analysis failed'],
      suggestions: ['Temporary AI service disruption. Please try again later.']
    };
  }
};

module.exports = { analyzeResumeMatch };