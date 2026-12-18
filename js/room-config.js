// 여러 휴대폰이 한 골목을 같이 쓰는 방 기능의 설정. 비어 있으면 방 없이 혼자 해 보기만 된다.
// url: Supabase 프로젝트 주소 (예: https://<프로젝트>.supabase.co)
// key: 공개해도 되는 publishable 키 (sb_publishable_...) 또는 예전 anon 키
// Realtime 설정의 'Allow public access to channels'가 켜져 있어야 한다 (기본값은 켜짐).
// 시험할 때는 tools/room-server.mjs가 이 파일 대신 자기 주소를 넣은 설정을 내준다.
(function (A) {
  A.roomConfig = {
    url: 'https://ujxpkwevzvgolqljcxim.supabase.co',
    key: 'sb_publishable_bmg5_g5LJdsHzc6Xz4obhQ_F0Km37Dg',
    publicBaseUrl: 'https://hoody-forj.github.io/golmok-map/'
  };
  if (typeof module !== 'undefined') module.exports = A.roomConfig;
})(globalThis.Alley = globalThis.Alley || {});
