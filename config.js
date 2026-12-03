// CommunityBridge public frontend configuration only. Never put service-role keys or provider secrets here.
window.COMMUNITYBRIDGE_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  // Set this after creating the receiving organisation in the institutional dashboard.
  publicOrgId: ""
};
// Compatibility alias for the retained V2 modules and database migration names.
window.FLOODBRIDGE_CONFIG = window.COMMUNITYBRIDGE_CONFIG;
