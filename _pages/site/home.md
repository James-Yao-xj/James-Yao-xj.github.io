---
layout: default
permalink: /
title: "北京大学 · 具身智能导航"
description: "姚行健（James Yao），北京大学计算机科学本科生。主要研究方向为具身智能导航。"
redirect_from:
  - /about/
  - /about.html
---

<main id="main" tabindex="-1" class="home">
  <section class="home-intro" aria-labelledby="hello">
    <div class="home-identity">
      <h1 id="hello" data-original-language><bdi lang="zh-Hans">姚行健</bdi> <bdi lang="en">James Yao</bdi></h1>
      <p class="home-affiliation">北京大学 · 计算机科学本科生</p>
      <p class="home-lead">{{ site.author.research_focus | escape }}</p>
      {% assign author = site.author %}
      {% include contact-links.html %}
    </div>
    <picture>
      <source type="image/webp" srcset="{{ '/images/portrait.webp' | relative_url }}">
      <img src="{{ '/images/Profile.png' | relative_url }}" width="529" height="644" fetchpriority="high" alt="姚行健的肖像">
    </picture>
  </section>
</main>
