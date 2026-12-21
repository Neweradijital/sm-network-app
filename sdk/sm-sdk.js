/* SM SDK 1.0 — SM NETWORK içinde açılan uygulamalar için.
   Kullanım: <script src="https://neweradijital.github.io/sm-network-app/sdk/sm-sdk.js"></script>
   SM.authenticate()            -> Promise<{username}>
   SM.createPayment({amount, memo}) -> Promise (transfer açılana kadar 'payments_not_available' hatası verir) */
(function () {
  'use strict';
  var pending = {};
  var seq = 0;

  function inSM() {
    return !!(window.SMBridge && window.SMBridge.postMessage) || (window.parent && window.parent !== window);
  }

  function send(type, data) {
    return new Promise(function (resolve, reject) {
      if (!inSM()) { reject(new Error('not_in_sm_browser')); return; }
      var id = 'sm' + (++seq) + '_' + Date.now();
      pending[id] = { resolve: resolve, reject: reject };
      var msg = { sm: true, id: id, type: type, data: data || {} };
      if (window.SMBridge && window.SMBridge.postMessage) window.SMBridge.postMessage(JSON.stringify(msg));
      else window.parent.postMessage(msg, '*');
      setTimeout(function () {
        if (pending[id]) { delete pending[id]; reject(new Error('timeout')); }
      }, type === 'hello' ? 5000 : 120000);
    });
  }

  window.addEventListener('message', function (e) {
    if (e.source !== window.parent && e.source !== window) return;
    var m = e.data;
    if (!m || m.sm_response !== true || !pending[m.id]) return;
    var p = pending[m.id];
    delete pending[m.id];
    if (m.error) p.reject(new Error(m.error)); else p.resolve(m.result);
  });

  window.SM = {
    version: '1.0.0',
    isInSMBrowser: inSM,
    ping: function () { return send('hello'); },
    authenticate: function () { return send('auth'); },
    createPayment: function (p) { return send('payment', p); }
  };
})();
