---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "shinka-rpc"
  text: Symmetric RPC bus
  image:
    src: ./img/logo.png
  tagline: Remote procedure call framework
  actions:
    - theme: brand
      text: 🚧 Getting started
      link: /getting-started
    - theme: alt
      text: API Reference
      link: /api-reference

features:
  - title: Symmetricity
    icon: ☯
    details: Server may send request to particular client and receive its
      response

  - title: Multi Language
    icon: 📢
    details: At the least python is already implemented and waiting to be
      published

  - title: Slim Protocol
    icon: 🤏
    details: As compact as possible exchange protocol minifies parasitic load on
      the network
  
  - title: Minimal dependency tree
    icon: 🔗
    details: reduces the attack vector across the supply chain. No external
      dependencies outside <b>@shinka-rpc</b> namespace

  - title: Pluggable transports
    icon: 🚂
    details: We provide
      <a href="https://www.npmjs.com/package/@shinka-rpc/shared-worker">SharedWorker</a>,
      <a href="https://www.npmjs.com/package/@shinka-rpc/dedicated-worker">DedicatedWorker</a>,
      <a href="https://www.npmjs.com/package/@shinka-rpc/web-socket">Websocket</a> and
      <a href="https://www.npmjs.com/package/@shinka-rpc/browser-extension">BrowserExtension</a>
      transports, but you are able to define your own

  - title: Pluggable serializers
    icon: 🖭
    details: We provide by default
      <a href="https://www.npmjs.com/package/@shinka-rpc/serializer-json">json</a>,
      <a href="https://www.npmjs.com/package/@shinka-rpc/serializer-bson">bson</a>,
      <a href="https://www.npmjs.com/package/@shinka-rpc/serializer-msgspec">msgspec</a>,
      <a href="https://www.npmjs.com/package/@shinka-rpc/serializer-yaml">YAML</a>,
      <a href="https://www.npmjs.com/package/@shinka-rpc/serializer-gzip">gzip</a> and
      <a href="https://www.npmjs.com/package/@shinka-rpc/serializer-base64">base64</a>
      serializers, but you are able to create your own

  - title: Pluggable <a href="./api-reference/limons/">LiMon</a>s
    icon: 🍋
    details: Liveness Monitors make decision about connection state. You can
      choose the best one for each case

  - title: Pluggable <a href="./api-reference/exclusive-lock.html">ExclusiveLock</a>
    icon: 🔒
    details: Powerful data channel management tool

  - title: Pluggable <a href="./api-reference/schedulers/">schedulers</a> of the <a href="./api-reference/core/pool.html">pool</a>
    icon: 🔃
    details: You can choose pool connection rotation logic
---
