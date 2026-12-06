/** Provider-neutral boundary for a future shared Bible/eBook assistant. No network or persistence. */
export interface ReaderAssistantContext {
  version: 1;
  source: 'ebook' | 'bible';
  documentId: string;
  location?: string;
  selection?: string;
}

export interface ReaderAssistantRequest {
  context: ReaderAssistantContext;
  question: string;
  conversationId?: string;
}

export interface ReaderAssistantResponse {
  answer: string;
  conversationId?: string;
}

export interface ReaderAssistantAdapter {
  ask(request: ReaderAssistantRequest, signal?: AbortSignal): Promise<ReaderAssistantResponse>;
}

/** Host must explicitly supply a provider and obtain consent before sending text. */
export const createReaderAssistant = (adapter: ReaderAssistantAdapter) => ({
  ask(request: ReaderAssistantRequest, consent: boolean, signal?: AbortSignal) {
    if (!consent) return Promise.reject(new Error('Assistant content sharing requires consent'));
    return adapter.ask(request, signal);
  },
});
