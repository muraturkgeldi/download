export function resolveDeviceId(){
  // el terminalinde sabit; web'de localStorage
  return localStorage.getItem("device_id") || "WEB-"+(navigator.userAgentData?.platform||"GEN");
}
