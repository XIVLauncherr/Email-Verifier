import { VerificationEngine } from '../engine/VerificationEngine';

self.onmessage = (e) => {
  const { emails, jobId } = e.data;
  const CHUNK_SIZE = 10;
  let processed = 0;
  
  const results = [];
  
  for (let i = 0; i < emails.length; i += CHUNK_SIZE) {
    const chunk = emails.slice(i, i + CHUNK_SIZE);
    const chunkResults = chunk.map(email => ({
      ...VerificationEngine.verify(email),
      jobId
    }));
    
    results.push(...chunkResults);
    processed += chunk.length;
    
    // Post progress update
    self.postMessage({
      type: 'PROGRESS',
      processed,
      total: emails.length,
      currentChunkResults: chunkResults
    });
  }
  
  // Post final results
  self.postMessage({
    type: 'COMPLETE',
    results
  });
};
