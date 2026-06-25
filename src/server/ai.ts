import { GoogleGenAI, Type } from "@google/genai";
import { Issue, Prediction } from "./db";

// Lazy-initialized Gemini client
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      console.warn("GEMINI_API_KEY is not configured or using default placeholder. AI analysis will run in fallback simulation mode.");
      return null;
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Categories list
export const CIVIC_CATEGORIES = [
  'Road Damage',
  'Pothole',
  'Streetlight Failure',
  'Water Leakage',
  'Garbage Overflow',
  'Illegal Dumping',
  'Drainage Blockage',
  'Tree Fall',
  'Electric Hazard',
  'Public Safety',
  'Other'
];

export interface AICategorizationResult {
  category: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  priority: 'Low' | 'Medium' | 'High' | 'Immediate';
  confidenceScore: number;
  suggestedDepartmentId: string;
  analysisExplanation: string;
}

// Map department names to IDs
const DEPT_MAP: Record<string, string> = {
  'public works': 'dept-1',
  'roads': 'dept-1',
  'potholes': 'dept-1',
  'streetlight': 'dept-2',
  'lighting': 'dept-2',
  'electrical': 'dept-2',
  'water': 'dept-3',
  'sanitation': 'dept-3',
  'leakage': 'dept-3',
  'waste': 'dept-4',
  'garbage': 'dept-4',
  'dumping': 'dept-4',
  'park': 'dept-5',
  'trees': 'dept-5',
  'forestry': 'dept-5',
  'safety': 'dept-6',
  'civil': 'dept-6',
  'hazard': 'dept-6'
};

function resolveDeptId(deptName: string): string {
  const normalized = deptName.toLowerCase();
  for (const [key, value] of Object.entries(DEPT_MAP)) {
    if (normalized.includes(key)) {
      return value;
    }
  }
  // Default fallback department
  return 'dept-1'; // Public Works & Roads
}

export async function analyzeAndCategorizeIssue(
  title: string,
  description: string,
  imageBase64?: string
): Promise<AICategorizationResult> {
  const client = getAiClient();

  if (!client) {
    // Local fallback heuristics if Gemini is not configured
    return simulateCategorization(title, description);
  }

  try {
    const prompt = `
Analyze this civic issue report and provide structured JSON categorization.
Title: "${title}"
Description: "${description}"

Categories: ${CIVIC_CATEGORIES.join(', ')}

Suggested Departments available:
- Public Works & Roads (handles pothole, road damage)
- Street Lighting & Grid (handles lights, electricity)
- Water & Sanitation Services (handles sewage, water leakage, pipes)
- Waste Management & Environment (garbage overflow, illegal dumping)
- Parks, Recreation & Trees (fallen branches, park overgrowth)
- Civil Engineering & Safety (structural safety, electrical grid hazard)

Identify duplicate potential, recommended priority, estimated severity, confidence, and resolve the most appropriate department.
`;

    // Construct parts array for image support
    const parts: any[] = [{ text: prompt }];
    if (imageBase64) {
      // Strip potential data URL prefix
      const matches = imageBase64.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
      let mimeType = 'image/jpeg';
      let data = imageBase64;
      if (matches && matches.length === 3) {
        mimeType = matches[1];
        data = matches[2];
      }
      parts.push({
        inlineData: {
          mimeType,
          data
        }
      });
    }

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: {
              type: Type.STRING,
              description: "Must be one of the specified civic categories."
            },
            severity: {
              type: Type.STRING,
              description: "Must be Low, Medium, High, or Critical."
            },
            priority: {
              type: Type.STRING,
              description: "Must be Low, Medium, High, or Immediate."
            },
            confidenceScore: {
              type: Type.NUMBER,
              description: "Float between 0.0 and 1.0 indicating model confidence."
            },
            suggestedDepartment: {
              type: Type.STRING,
              description: "Name of the recommended department."
            },
            analysisExplanation: {
              type: Type.STRING,
              description: "Short explanation of the damage detected, severity estimation, and duplicates warning."
            }
          },
          required: ["category", "severity", "priority", "confidenceScore", "suggestedDepartment", "analysisExplanation"]
        }
      }
    });

    const text = response.text?.trim() || '{}';
    const result = JSON.parse(text);

    return {
      category: CIVIC_CATEGORIES.includes(result.category) ? result.category : 'Other',
      severity: ['Low', 'Medium', 'High', 'Critical'].includes(result.severity) ? result.severity as any : 'Medium',
      priority: ['Low', 'Medium', 'High', 'Immediate'].includes(result.priority) ? result.priority as any : 'Medium',
      confidenceScore: typeof result.confidenceScore === 'number' ? result.confidenceScore : 0.85,
      suggestedDepartmentId: resolveDeptId(result.suggestedDepartment || ''),
      analysisExplanation: result.analysisExplanation || 'AI Analysis completed successfully.'
    };

  } catch (err) {
    console.error("Gemini issue analysis failed, using fallback:", err);
    return simulateCategorization(title, description);
  }
}

export async function runPredictiveAnalytics(issues: Issue[]): Promise<Omit<Prediction, 'id' | 'createdAt'>[]> {
  const client = getAiClient();

  if (!client || issues.length === 0) {
    return simulatePredictions();
  }

  try {
    const historicalDataSummary = issues.map(i => ({
      category: i.category,
      lat: i.latitude,
      lng: i.longitude,
      status: i.status,
      severity: i.severity,
      createdAt: i.createdAt
    }));

    const prompt = `
Analyze the historical civic reports database below and predict 4 probable future hotspots of infrastructure degradation, garbage accumulations, or water leakages in San Francisco.
Historical data summaries:
${JSON.stringify(historicalDataSummary, null, 2)}

Provide structured JSON predictions including exact coordinates (close to SF area, around 37.7749 lat, -122.4194 lng), a risk score (0 to 100), report density, general trend, specific details, seasonal factors, and weather correlation.
`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING, description: "Predictive issue category (e.g., Pothole, Water Leakage)" },
              latitude: { type: Type.NUMBER, description: "Predicted hotspot latitude" },
              longitude: { type: Type.NUMBER, description: "Predicted hotspot longitude" },
              locationName: { type: Type.STRING, description: "Descriptive name of the area" },
              riskScore: { type: Type.INTEGER, description: "Risk Score 1 to 100" },
              density: { type: Type.NUMBER, description: "Predicted reports density per square kilometer" },
              trend: { type: Type.STRING, description: "increasing, stable, or decreasing" },
              details: { type: Type.STRING, description: "Deterioration detail and reasoning" },
              seasonalFactors: { type: Type.STRING, description: "Influence of seasonality (summer crowds, winter cold, etc.)" },
              weatherCorrelation: { type: Type.STRING, description: "How precipitation or heat shifts trigger this" }
            },
            required: ["category", "latitude", "longitude", "locationName", "riskScore", "density", "trend", "details", "seasonalFactors", "weatherCorrelation"]
          }
        }
      }
    });

    const text = response.text?.trim() || '[]';
    return JSON.parse(text);

  } catch (err) {
    console.error("Gemini predictive sweep failed, using fallback:", err);
    return simulatePredictions();
  }
}

// Local simulation algorithms
function simulateCategorization(title: string, description: string): AICategorizationResult {
  const text = (title + ' ' + description).toLowerCase();
  let category = 'Other';
  let severity: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
  let priority: 'Low' | 'Medium' | 'High' | 'Immediate' = 'Medium';
  let suggestedDepartmentId = 'dept-1';
  let explanation = 'Heuristic classification. Detects text matching of key terms.';

  if (text.includes('pothole') || text.includes('cracks') || text.includes('asphalt') || text.includes('pavement')) {
    category = 'Pothole';
    severity = 'Medium';
    priority = 'Medium';
    suggestedDepartmentId = 'dept-1';
    explanation = 'Detected Road / Asphalt keywords. Recommended Pothole division assignment.';
  } else if (text.includes('streetlight') || text.includes('lamp') || text.includes('darkness') || text.includes('bulb')) {
    category = 'Streetlight Failure';
    severity = 'Medium';
    priority = 'High';
    suggestedDepartmentId = 'dept-2';
    explanation = 'Detected lighting system keywords. Safety alert triggered for blackout zone.';
  } else if (text.includes('leak') || text.includes('gushing') || text.includes('flooding') || text.includes('burst') || text.includes('pipe') || text.includes('water')) {
    category = 'Water Leakage';
    severity = 'High';
    priority = 'Immediate';
    suggestedDepartmentId = 'dept-3';
    explanation = 'Detected active water main / flow keywords. Immediate dispatch recommended for resource conservation.';
  } else if (text.includes('trash') || text.includes('garbage') || text.includes('overflow') || text.includes('litter') || text.includes('bin')) {
    category = 'Garbage Overflow';
    severity = 'Low';
    priority = 'Low';
    suggestedDepartmentId = 'dept-4';
    explanation = 'Detected overflowing public bins. Routed to sanitation sweep routes.';
  } else if (text.includes('dump') || text.includes('dumping') || text.includes('debris') || text.includes('construction waste')) {
    category = 'Illegal Dumping';
    severity = 'Medium';
    priority = 'Medium';
    suggestedDepartmentId = 'dept-4';
    explanation = 'Detected illegal commercial waste or debris dumping. Flagged for environmental protection cleanup.';
  } else if (text.includes('drain') || text.includes('clog') || text.includes('sewer') || text.includes('blockage')) {
    category = 'Drainage Blockage';
    severity = 'High';
    priority = 'High';
    suggestedDepartmentId = 'dept-3';
    explanation = 'Detected blocked storm drain. Flooding hazard flagged.';
  } else if (text.includes('tree') || text.includes('branch') || text.includes('fallen') || text.includes('overgrow') || text.includes('bush')) {
    category = 'Tree Fall';
    severity = 'Medium';
    priority = 'Medium';
    suggestedDepartmentId = 'dept-5';
    explanation = 'Detected forestry obstruction. Assigned to parks and arborists division.';
  } else if (text.includes('wire') || text.includes('shock') || text.includes('power line') || text.includes('electrical') || text.includes('sparks')) {
    category = 'Electric Hazard';
    severity = 'Critical';
    priority = 'Immediate';
    suggestedDepartmentId = 'dept-6';
    explanation = 'CRITICAL: Live wires or sparking components detected. Extreme public injury risk. Immediate fire/power grid coordination dispatched.';
  } else if (text.includes('crime') || text.includes('harass') || text.includes('theft') || text.includes('suspicious') || text.includes('safety')) {
    category = 'Public Safety';
    severity = 'High';
    priority = 'High';
    suggestedDepartmentId = 'dept-6';
    explanation = 'Detected neighborhood security issue. Alerting local community and civil safety units.';
  }

  return {
    category,
    severity,
    priority,
    confidenceScore: 0.85,
    suggestedDepartmentId,
    analysisExplanation: `[Heuristics Engine] ${explanation}`
  };
}

function simulatePredictions(): Omit<Prediction, 'id' | 'createdAt'>[] {
  return [
    {
      category: 'Pothole',
      latitude: 37.7794,
      longitude: -122.4110,
      locationName: 'SOMA / Market District',
      riskScore: 84,
      density: 4.8,
      trend: 'increasing',
      details: 'Aging asphalt and heavy city bus traffic indicates highly probable pavement degradation and micro-pothole growth.',
      seasonalFactors: 'Heavy commercial utility loads combined with heat fluctuations.',
      weatherCorrelation: 'Precipitation expands pavement micro-fissures, forming rapid cavities.'
    },
    {
      category: 'Garbage Overflow',
      latitude: 37.7850,
      longitude: -122.4300,
      locationName: 'Lower Pacific Heights / Fillmore Plaza',
      riskScore: 76,
      density: 3.2,
      trend: 'increasing',
      details: 'Dense restaurant footprint coupled with heavy weekend footfalls historical indicators predict waste bin overflows.',
      seasonalFactors: 'High weekend street-dining and community activities.',
      weatherCorrelation: 'Warm sunny weather increases public beverage container disposal by 35%.'
    },
    {
      category: 'Water Leakage',
      latitude: 37.7500,
      longitude: -122.4400,
      locationName: 'Noe Valley North',
      riskScore: 68,
      density: 2.5,
      trend: 'stable',
      details: 'Historical trends show aging sub-surface joints under continuous high flow pressure. Vibrations from nearby rail repairs could trigger micro-leak expansions.',
      seasonalFactors: 'Thermal expansions and soil shifts from seasonal moisture levels.',
      weatherCorrelation: 'Severe dry spells compact subsoil clay, placing lateral shear stress on joints.'
    },
    {
      category: 'Tree Fall',
      latitude: 37.7680,
      longitude: -122.4820,
      locationName: 'Golden Gate Park East Entrance',
      riskScore: 59,
      density: 1.9,
      trend: 'stable',
      details: 'Densely wooded area with high eucalyptus concentration. Wind gust modeling predicts branch split risk on older limbs.',
      seasonalFactors: 'High dry winds during late autumn/summer cycles.',
      weatherCorrelation: 'Wind gusts exceeding 35 mph pose a high snap risk.'
    }
  ];
}
