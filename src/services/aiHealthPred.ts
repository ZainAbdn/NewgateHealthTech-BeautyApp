// src/services/aiHealthPred.ts
import { IvyScanResponse } from '../types/biometrics';

const API_ENDPOINT = 'https://facial-scan.aihealthpred.com/v1/scan/analyze';

export class AiHealthPredService {
  /**
   * Transmits a base64 encoded RGB frame to Ivy AI for cosmetic analysis.
   * @param base64Uri Data URI formatted string (e.g., "data:image/jpeg;base64,...")
   * @param apiKey Your Ivy AI Bearer token
   */
  static async executeFacialScan(base64Uri: string, apiKey: string): Promise<IvyScanResponse> {
    // Ensure payload does not exceed Ivy AI's 4MB limit before sending
    const sizeInBytes = Math.ceil((base64Uri.length * 3) / 4);
    if (sizeInBytes > 4194304) {
      throw new Error('Payload Too Large: Image exceeds the 4 MB API limit.');
    }

    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ image: base64Uri }),
      });

      if (!response.ok) {
        throw new Error(`Ivy AI API responded with status code: ${response.status}`);
      }

      const data = await response.json();
      return data as IvyScanResponse;
    } catch (error) {
      console.error('Error executing remote facial scan analysis:', error);
      throw error;
    }
  }
}
