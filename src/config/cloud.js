const CLOUD_CONFIG = {
  enabled: false,

  obs: {
    endpoint: '',
    bucket: '',
    region: 'cn-north-4',
    ak: '',
    sk: '',
    publicUrl: '',
  },

  modelarts: {
    enabled: false,
    endpoint: '',
    modelId: '',
    apiKey: '',
  },

  dataSources: {
    literatures: '',
    policies: '',
    topics: '',
  },
};

export function getCloudConfig() {
  const stored = localStorage.getItem('jutu_cloud_config');
  if (stored) {
    try {
      return { ...CLOUD_CONFIG, ...JSON.parse(stored) };
    } catch {
      // ignore
    }
  }
  return CLOUD_CONFIG;
}

export function saveCloudConfig(updates) {
  const current = getCloudConfig();
  const next = { ...current, ...updates };
  localStorage.setItem('jutu_cloud_config', JSON.stringify(next));
  return next;
}

export function isCloudEnabled() {
  return getCloudConfig().enabled === true;
}

export function isModelArtsEnabled() {
  const cfg = getCloudConfig();
  return cfg.enabled === true && cfg.modelarts.enabled === true;
}

export function getObsUrl(key) {
  const cfg = getCloudConfig();
  if (!cfg.obs.publicUrl) return null;
  const base = cfg.obs.publicUrl.replace(/\/$/, '');
  return `${base}/${key.replace(/^\//, '')}`;
}