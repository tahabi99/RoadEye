/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Body parser for JSON with base64 road inspection photos
app.use(express.json({ limit: '25mb' }));

// Initialize Google GenAI client (Server-side only)
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// ---------------- API ENDPOINTS ----------------

// Road Damage Image / Context Analysis via Gemini 3.8 Flash
app.post('/api/analyze-road', async (req: Request, res: Response) => {
  try {
    const {
      imageBase64,
      mimeType = 'image/jpeg',
      roadName = 'Dhaka-Chattogram Highway (N1)',
      location = 'Comilla Bypass, Bangladesh',
      roadClass = 'national_highway',
      notes = '',
    } = req.body;

    if (!ai) {
      // Deterministic realistic AI analysis fallback if API key not available
      return res.json({
        success: true,
        source: 'local_deterministic_engine',
        data: getFallbackAnalysis(roadName, location, roadClass, notes),
      });
    }

    const systemInstruction = `
You are the Chief Pavement Inspection AI Engine for Bangladesh Roads & Highways Department (RHD / সড়ক ও জনপথ অধিদপ্তর).
Your job is to analyze road distress imagery and engineering telemetry on Bangladesh national highways (N1-N8), regional corridors, and urban city corporations (DNCC, DSCC, CCC).
You diagnose pavement distress types (e.g. Deep Potholes, Alligator Fatigue Cracking, Rutting, Edge Failure, Waterlogged Subgrade Erosion), estimate Pavement Condition Index (PCI 0-100), identify root causes (e.g., 40T overloaded multi-axle freight trucks, monsoon flood submersion, poor bitumen binding grade 60/70), and specify exact RHD Standard repair interventions and BDT cost brackets.

Output strictly valid JSON complying with the requested schema.
`;

    const promptText = `Analyze this road distress image and field context:
Road Name: ${roadName}
Location: ${location}
Classification: ${roadClass}
Field Inspector Notes: ${notes || 'Visual distress detected during road survey'}

Provide detailed diagnosis, distress classification, PCI score (0 to 100), estimated damage area in sq. meters, depth in cm (if pothole/rutting), severity, root cause, RHD repair prescription, and monsoon vulnerability assessment.`;

    const contents: any[] = [];
    if (imageBase64) {
      // Remove data:image/...;base64, prefix if present
      const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, '');
      contents.push({
        inlineData: {
          mimeType,
          data: cleanBase64,
        },
      });
    }
    contents.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: { parts: contents },
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            distressType: {
              type: Type.STRING,
              description: 'Primary distress category (e.g. pothole_deep, alligator_cracking, rutting, ravelling, edge_break, waterlogged_depression)',
            },
            distressTitle: {
              type: Type.STRING,
              description: 'Human readable title in English and Bengali',
            },
            severity: {
              type: Type.STRING,
              description: 'critical, high, medium, or low',
            },
            confidenceScore: {
              type: Type.NUMBER,
              description: 'Confidence percentage (e.g. 94.5)',
            },
            estimatedAreaSqMeters: {
              type: Type.NUMBER,
              description: 'Estimated affected area in square meters',
            },
            estimatedDepthCm: {
              type: Type.NUMBER,
              description: 'Estimated depth in cm',
            },
            pciScore: {
              type: Type.NUMBER,
              description: 'Pavement Condition Index (0-100)',
            },
            rootCause: {
              type: Type.STRING,
              description: 'Engineering root cause specific to Bangladesh traffic and climate',
            },
            rhdRepairTechnique: {
              type: Type.STRING,
              description: 'Official RHD Standard repair methodology',
            },
            monsoonImpact: {
              type: Type.STRING,
              description: 'Monsoon vulnerability and water-table drainage risk',
            },
            recommendedMaterials: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'List of specific materials (e.g. 60/70 Bitumen, Polymer Modified Bitumen, Geotextile)',
            },
            urgencyTier: {
              type: Type.STRING,
              description: 'P1 - Critical (24h), P2 - Urgent (7d), P3 - Scheduled (30d)',
            },
            keyRecommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Actionable steps for field engineering crew',
            },
          },
          required: [
            'distressType',
            'distressTitle',
            'severity',
            'confidenceScore',
            'estimatedAreaSqMeters',
            'pciScore',
            'rootCause',
            'rhdRepairTechnique',
            'monsoonImpact',
            'recommendedMaterials',
            'urgencyTier',
            'keyRecommendations',
          ],
        },
      },
    });

    const parsedData = JSON.parse(response.text || '{}');
    return res.json({
      success: true,
      source: 'gemini-3.8-flash',
      data: parsedData,
    });
  } catch (error: any) {
    console.error('Error analyzing road distress:', error);
    // Provide safe deterministic fallback on API error
    return res.json({
      success: true,
      source: 'fallback_due_to_upstream_error',
      data: getFallbackAnalysis(
        req.body?.roadName || 'National Highway N1',
        req.body?.location || 'Chittagong Corridor',
        req.body?.roadClass || 'national_highway',
        req.body?.notes || ''
      ),
    });
  }
});

// AI Civil Engineer Consultant Chat
app.post('/api/chat-consult', async (req: Request, res: Response) => {
  try {
    const { message, context } = req.body;

    if (!ai) {
      return res.json({
        reply: getFallbackConsultReply(message),
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: `
You are the Lead Highway & Materials Engineer at RoadEye AI Bangladesh.
Context: ${JSON.stringify(context || {})}
Question from Inspector / Citizen: "${message}"

Answer concisely and authoritatively. Reference RHD (Roads and Highways Department) specifications, ASTM D6433 Pavement Condition standards, monsoon drainage, and Bangladesh local conditions (heavy overloaded axles, waterlogging, 60/70 grade bitumen vs PMB).
Use natural professional English with relevant Bengali road terminology where helpful.
`,
    });

    return res.json({
      reply: response.text || 'No response generated.',
    });
  } catch (err: any) {
    console.error('Consultation chat error:', err);
    return res.json({
      reply: getFallbackConsultReply(req.body?.message || ''),
    });
  }
});

// Tender Specification / Executive Repair Brief Generator
app.post('/api/tender-brief', async (req: Request, res: Response) => {
  try {
    const { roadData, boqData } = req.body;

    if (!ai) {
      return res.json({
        brief: generateFallbackTenderBrief(roadData, boqData),
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: `
Generate an Official RHD Engineering Procurement & Repair Tender Brief for Bangladesh:
Road Details: ${JSON.stringify(roadData || {})}
BOQ & Cost Estimate: ${JSON.stringify(boqData || {})}

Include:
1. Executive Summary & Site Distress Overview (with Bengali title)
2. Technical Scope of Works (Milling, Aggregate Base, Tack Coat, Hot-Mix AC Wearing Course)
3. Quality Assurance & Material Specifications (Marshall Stability, Aggregate Crushing Value, Bitumen Penetration 60/70)
4. Monsoon Water-proofing & Drainage Mitigation
5. Traffic Safety & Lane Diversion Protocol during work hours
Format with crisp Markdown sections and bullet points.
`,
    });

    return res.json({
      brief: response.text || 'Unable to generate brief.',
    });
  } catch (err: any) {
    console.error('Tender brief error:', err);
    return res.json({
      brief: generateFallbackTenderBrief(req.body?.roadData, req.body?.boqData),
    });
  }
});

// Helper Fallback functions
function getFallbackAnalysis(roadName: string, location: string, roadClass: string, notes: string) {
  const isPothole = notes.toLowerCase().includes('pothole') || notes.toLowerCase().includes('hole');
  const isCrack = notes.toLowerCase().includes('crack') || notes.toLowerCase().includes('alligator');

  if (isCrack) {
    return {
      distressType: 'alligator_cracking',
      distressTitle: 'Alligator Fatigue Cracking (কুমিরের চামড়ার মতো ফাটল)',
      severity: 'high',
      confidenceScore: 92.4,
      estimatedAreaSqMeters: 45.0,
      estimatedDepthCm: 5.0,
      pciScore: 42,
      rootCause: 'Repeated tensile strain at base of asphalt layer caused by heavy 30T+ truck axles and moisture ingress in granular base course.',
      rhdRepairTechnique: 'Full-Depth Reclamation (FDR) with 50mm Asphalt Concrete Wearing Course (ACWC) and Bituminous Tack Coat.',
      monsoonImpact: 'High risk of complete base washout during upcoming monsoon if unsealed; water penetrates subgrade causing foundation softening.',
      recommendedMaterials: [
        'Bitumen 60/70 Grade',
        'Cationic Rapid Setting Bitumen Emulsion (CRS-1)',
        'Crushed Stone Aggregate Base (Grade-1, ACV < 25%)',
        'Polymer Modified Bitumen (PMB) for wearing layer',
      ],
      urgencyTier: 'P2 - Urgent (7d)',
      keyRecommendations: [
        'Saw-cut rectangular perimeter at least 300mm into sound surrounding pavement.',
        'Excavate failed asphalt layer down to unaffected stone aggregate base.',
        'Compact sub-base with 10-ton tandem vibratory roller to minimum 98% MDD.',
        'Apply CRS-1 emulsion tack coat at 0.30 kg/m² before laying hot asphalt mix at 145°C.',
      ],
    };
  }

  return {
    distressType: 'pothole_deep',
    distressTitle: 'Deep Impact Pothole with Base Exposure (গভীর গর্ত ও ক্ষয়)',
    severity: 'critical',
    confidenceScore: 95.8,
    estimatedAreaSqMeters: 18.5,
    estimatedDepthCm: 14.0,
    pciScore: 31,
    rootCause: 'Stripping of bitumen film from stone aggregates due to standing water infiltration, accelerated by severe dynamic axle pounding.',
    rhdRepairTechnique: 'Deep Patch Repair: Excavation of wet subgrade, aggregate base re-compaction, geotextile barrier, and 2-course hot-mix asphalt paving.',
    monsoonImpact: 'Extreme hazard: deep pothole acts as water sump, causing rapid hydrostatic cavitation that expands damage by 200% within 14 days of rain.',
    recommendedMaterials: [
      'Dense Bituminous Macadam (DBM 75mm)',
      'Asphalt Concrete Wearing Course (ACWC 50mm)',
      'Heavy-duty Non-woven Geotextile Membrane',
      'Anti-stripping chemical additive for 60/70 bitumen',
    ],
    urgencyTier: 'P1 - Critical (24h)',
    keyRecommendations: [
      'Erect emergency reflective retro-reflective hazard drums immediately to prevent vehicle axle snapping.',
      'Dewater and clear all saturated loose debris using mechanical air blower.',
      'Place geotextile fabric to prevent fine subgrade soil pumping under traffic.',
      'Place hot mix asphalt in two compacted lifts with pneumatic tyre roller.',
    ],
  };
}

function getFallbackConsultReply(message: string): string {
  const msg = message.toLowerCase();
  if (msg.includes('bitumen') || msg.includes('grade')) {
    return 'For Bangladesh tropical monsoon climate with high summer surface temperatures (up to 60°C) and heavy monsoon rainfall, RHD standard specifications mandate 60/70 penetration grade bitumen for wearing courses. For heavy traffic corridors like N1 (Dhaka-Chittagong) and N8 (Padma Expressway), Polymer Modified Bitumen (PMB) with PG 76-22 is strongly recommended to prevent rutting and moisture stripping.';
  }
  if (msg.includes('cost') || msg.includes('rate') || msg.includes('budget')) {
    return 'According to the updated RHD Schedule of Rates: 40mm Asphalt Concrete Wearing Course costs ~৳18,800/m³, Dense Bituminous Macadam (DBM) is ~৳15,200/m³, while cold-mix emergency pothole repair is ~৳12,500/m³. Tack coat with cationic emulsion averages ৳95/m². Full-depth pothole repair typically averages ৳2,800 to ৳4,200 per square meter including equipment and labor.';
  }
  return 'RoadEye AI Highway Maintenance Guideline: In Bangladesh, over 65% of premature asphalt failures stem from drainage deficiencies combined with axle overloading exceeding the legal 10-ton axle limit. Standard protocol requires establishing a 3% pavement cross-slope (camber), cleaning side drains before June monsoon onset, and using geotextile separation layers under vulnerable low-lying highway embankments.';
}

function generateFallbackTenderBrief(roadData: any, boqData: any): string {
  const rName = roadData?.roadName || 'Dhaka - Chittagong National Highway (N1)';
  const loc = roadData?.location || 'Feni - Mirsharai Section';
  const totalLakh = boqData?.grandTotalLakhBdt || '12.45';

  return `
# GOVERNMENT OF THE PEOPLE'S REPUBLIC OF BANGLADESH
## ROADS AND HIGHWAYS DEPARTMENT (RHD) / সড়ক ও জনপথ অধিদপ্তর
### WORK ORDER & TECHNICAL TENDER SPECIFICATION

**Project Title:** Emergency & Structured Bituminous Pavement Rehabilitation  
**Corridor:** ${rName} (${loc})  
**Document Ref:** RHD-BD-2026-TE-0892  
**Estimated Project Cost:** ৳ ${totalLakh} Lakh BDT  

---

### 1. Scope of Work (কাজের পরিধি)
1. Milling of distressed bituminous surfaces to a nominal depth of 50mm–120mm using cold-planer milling machinery.
2. Treatment and re-compaction of underlying crushed stone base course (Grade-1) to not less than 98% Modified Proctor Density (MDD).
3. Installation of continuous non-woven geotextile drainage membrane across vulnerable low-lying waterlogged segments.
4. Application of rapid setting cationic bitumen emulsion tack coat at 0.30 kg/m² uniformly sprayed via calibrated distributor truck.
5. Placement and mechanical finishing of Hot Mix Asphalt Concrete (Wearing Course) 50mm compacted thickness at 140°C–160°C.

### 2. Quality Control & ASTM / RHD Standards
- **Aggregate Crushing Value (ACV):** Maximum 24% (hard crushed granite / stone from Sylhet Bholaganj or imported boulders).
- **Marshall Stability:** Minimum 10.0 kN at 60°C for 30 minutes immersion.
- **Bitumen Binder:** Grade 60/70 conforming to AASHTO M20 with anti-stripping agent dosage of 0.5% by weight.
- **Compaction Standard:** 98% of laboratory Marshall density achieved via minimum 3-point rolling (breakdown, intermediate pneumatic tyre, finish tandem).

### 3. Traffic Safety & Work Zone Management
- Work shall be scheduled primarily during off-peak hours (10:00 PM to 06:00 AM) on high-traffic national highways.
- Continuous retro-reflective traffic channelizing drums, flashing solar LED arrow boards, and dedicated flaggers shall be deployed at least 500m in advance of the work zone.
`;
}

// ---------------- VITE / STATIC SERVING ----------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production: serve built static client
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RoadEye AI Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
