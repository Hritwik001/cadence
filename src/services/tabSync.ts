import type { Issue } from '../domain/types';

const CHANNEL_NAME = 'cadence-enterprise-workboard-sync-v1';

export type TabSyncMessage =
  | {
      type: 'ISSUE_UPSERTED';
      senderTabId: string;
      issue: Issue;
    }
  | {
      type: 'ISSUE_DELETED';
      senderTabId: string;
      issueId: string;
    }
  | {
      type: 'DATASET_RESET';
      senderTabId: string;
    };

function generateTabId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

class TabSyncService {
  private readonly tabId = generateTabId();
  private channel: BroadcastChannel | null = null;
  private listeners = new Set<(msg: TabSyncMessage) => void>();

  public start(onMessage: (msg: TabSyncMessage) => void): () => void {
    this.ensureChannel();
    this.listeners.add(onMessage);

    return () => {
      this.listeners.delete(onMessage);
      if (this.listeners.size === 0 && this.channel) {
        this.channel.close();
        this.channel = null;
      }
    };
  }

  public broadcastUpsert(issue: Issue): void {
    this.post({
      type: 'ISSUE_UPSERTED',
      senderTabId: this.tabId,
      issue,
    });
  }

  public broadcastDelete(issueId: string): void {
    this.post({
      type: 'ISSUE_DELETED',
      senderTabId: this.tabId,
      issueId,
    });
  }

  public broadcastReset(): void {
    this.post({
      type: 'DATASET_RESET',
      senderTabId: this.tabId,
    });
  }

  private ensureChannel(): void {
    if (this.channel || typeof BroadcastChannel === 'undefined') {
      return;
    }
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.channel.onmessage = (event: MessageEvent<TabSyncMessage>) => {
      const data = event.data;
      if (!data || data.senderTabId === this.tabId) {
        return;
      }
      for (const listener of this.listeners) {
        listener(data);
      }
    };
  }

  private post(message: TabSyncMessage): void {
    this.ensureChannel();
    this.channel?.postMessage(message);
  }
}

export const tabSync = new TabSyncService();
