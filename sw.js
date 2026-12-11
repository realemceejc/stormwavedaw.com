/* STORMWAVE site runtime: renders the page template with its logic, as small as it can be.
   Template: {{path}} in text and attributes, <sc-if value>, <sc-for list as>, onClick handlers.
   Each change re-renders and morphs the page in place (videos keep playing, nothing flashes). */
(function () {
  'use strict';

  var ROUTES = {
    home: '/', create: '/create/', automation: '/automation/', mixer: '/mixer/', work: '/work-like-your-daw/',
    themes: '/themes/', pricing: '/pricing/', legal: '/legal/', plugins: '/plugins/'
  };
  var TITLES = {
    home: 'STORMWAVE — make the song in your head', create: 'Create · STORMWAVE', automation: 'Automation & Moves · STORMWAVE',
    mixer: 'Mixer & FX · STORMWAVE', work: 'Work like your DAW · STORMWAVE', themes: 'Themes · STORMWAVE',
    pricing: 'Pricing · STORMWAVE', plugins: 'Plugins · the FORGE suite · STORMWAVE', legal: 'Help, refunds, privacy & terms · STORMWAVE'
  };
  window.SW_ROUTES = ROUTES;
  function pageOfPath(path) {
    path = (path || '/').replace(/index\.html$/, '');
    if (path.charAt(path.length - 1) !== '/') path += '/';
    for (var k in ROUTES) if (ROUTES[k] === path) return k;
    return 'home';
  }

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    var s = typeof patch === 'function' ? patch(this.state) : patch;
    for (var k in s) this.state[k] = s[k];
    schedule();
  };
  window.DCLogic = DCLogic;

  var app, tpl, root, queued = false;
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; render(); }); } }

  function lookup(scope, expr) {
    expr = expr.trim();
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    var parts = expr.split('.'), v;
    for (var i = scope.length - 1; i >= 0; i--)
      if (scope[i] && Object.prototype.hasOwnProperty.call(scope[i], parts[0])) { v = scope[i][parts[0]]; break; }
    for (var j = 1; j < parts.length && v != null; j++) v = v[parts[j]];
    return v;
  }
  var BIND = /\{\{([^}]*)\}\}/g;
  function interp(text, scope) {
    return text.replace(BIND, function (_, e) { var v = lookup(scope, e); return v == null ? '' : String(v); });
  }
  function whole(text) { var m = /^\s*\{\{([^}]*)\}\}\s*$/.exec(text); return m ? m[1] : null; }

  /** The template, evaluated: real nodes (handlers kept on the node as __on). */
  function build(node, scope, out) {
    if (node.nodeType === 3) { out.push(document.createTextNode(interp(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    if (tag === 'helmet') return;
    if (tag === 'sc-if') {
      if (lookup(scope, whole(node.getAttribute('value')) || 'false')) kids(node, scope, out);
      return;
    }
    if (tag === 'sc-for') {
      var list = lookup(scope, whole(node.getAttribute('list')) || '') || [], as = node.getAttribute('as') || 'item';
      for (var i = 0; i < list.length; i++) { var s = {}; s[as] = list[i]; kids(node, scope.concat([s]), out); }
      return;
    }
    var el = node.namespaceURI && node.namespaceURI !== 'http://www.w3.org/1999/xhtml'
      ? document.createElementNS(node.namespaceURI, node.tagName) : document.createElement(tag);
    for (var a = 0; a < node.attributes.length; a++) {
      var at = node.attributes[a], name = at.name;
      if (name.indexOf('hint-') === 0) continue;
      if (/^on[a-z]+$/i.test(name)) {
        var fn = lookup(scope, whole(at.value) || '');
        if (typeof fn === 'function') { el.__on = el.__on || {}; el.__on[name.slice(2).toLowerCase()] = fn; }
        continue;
      }
      el.setAttribute(name, at.value.indexOf('{{') >= 0 ? interp(at.value, scope) : at.value);
    }
    var inner = [];
    kids(tag === 'template' ? node.content : node, scope, inner);
    for (var k = 0; k < inner.length; k++) el.appendChild(inner[k]);
    out.push(el);
  }
  function kids(node, scope, out) { for (var c = node.firstChild; c; c = c.nextSibling) build(c, scope, out); }

  function handle(e) {
    for (var n = e.target; n && n !== root.parentNode; n = n.parentNode)
      if (n.__on && n.__on[e.type]) {
        if (n.localName === 'a' && e.type === 'click') {
          var href = n.getAttribute('href') || '';
          if (href.charAt(0) !== '/' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;   // (a new tab: the browser's)
          e.preventDefault();
        }
        n.__on[e.type].call(app, e);
        return;
      }
  }

  /** Makes `to` look like `from` with as few changes as it can (same tags in place are kept). */
  function morph(to, from) {
    if (to.nodeType === 3) { if (to.nodeValue !== from.nodeValue) to.nodeValue = from.nodeValue; return; }
    var i, a;
    for (i = to.attributes.length - 1; i >= 0; i--) { a = to.attributes[i]; if (!from.hasAttribute(a.name)) to.removeAttribute(a.name); }
    for (i = 0; i < from.attributes.length; i++) { a = from.attributes[i]; if (to.getAttribute(a.name) !== a.value) to.setAttribute(a.name, a.value); }
    to.__on = from.__on;
    if (to.localName === 'style' || to.localName === 'script') { if (to.textContent !== from.textContent) to.textContent = from.textContent; return; }
    morphKids(to, Array.prototype.slice.call(from.childNodes));
  }
  function same(a, b) { return a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.localName === b.localName && (a.localName !== 'video' || a.getAttribute('src') === b.getAttribute('src')))); }
  function morphKids(parent, wanted) {
    var have = Array.prototype.filter.call(parent.childNodes, function (n) { return n.nodeType === 1 || n.nodeType === 3; });
    var i = 0;
    for (; i < wanted.length; i++) {
      var h = have[i];
      if (h && same(h, wanted[i])) morph(h, wanted[i]);
      else if (h) parent.replaceChild(wanted[i], h);
      else parent.appendChild(wanted[i]);
    }
    for (; i < have.length; i++) if (have[i].parentNode === parent) parent.removeChild(have[i]);
  }

  function render() {
    var vals = app.renderVals();
    var out = [];
    kids(tpl.content, [vals], out);
    morphKids(root, out);
    var t = TITLES[app.state.page];
    if (t && document.title !== t) document.title = t;
  }

  function start() {
    tpl = document.getElementById('sw-template');
    root = document.getElementById('sw-root');
    var Component = window.SWComponent;
    app = new Component({});
    // real pages: each part of the site has its own address (shareable, back and forward work)
    app.state.page = pageOfPath(location.pathname);
    app.go = function (page) {
      if (ROUTES[page] && location.pathname !== ROUTES[page]) history.pushState({ page: page }, '', ROUTES[page]);
      this.setState({ page: page });
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    };
    var goLegal = app.goLegal;
    app.goLegal = function (part) {
      if (location.pathname !== ROUTES.legal) history.pushState({ page: 'legal' }, '', ROUTES.legal + '#' + part);
      goLegal.call(this, part);
    };
    window.addEventListener('popstate', function () { app.setState({ page: pageOfPath(location.pathname) }); });
    ['click', 'input', 'change'].forEach(function (type) { root.addEventListener(type, handle); });
    render();
    if (location.hash) setTimeout(function () { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }, 80);
    document.documentElement.setAttribute('data-ready', '1');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
