---
layout: default
permalink: /
title: "Home"
description: "James Yao (姚行健), computer science student at Peking University. Course notes, teaching materials, projects and campus photography."
redirect_from:
  - /about/
  - /about.html
---

<main id="main" tabindex="-1" class="home">
  <section class="home-intro" aria-labelledby="hello">
    <div>
      <p class="home-name"><bdi>James Yao · 北京</bdi></p>
      <h1 id="hello">Hi, I’m James Yao.</h1>
      <p class="home-lead">I’m a computer science student at Peking University, originally from Chengdu. I’m interested in AI, and this is where I share my course notes, teaching materials and projects.</p>
      <div class="home-paths">
        <a href="{{ '/learning/school-note/' | relative_url }}">课程笔记 <span aria-hidden="true">→</span></a>
        <a href="{{ '/teaching/' | relative_url }}">教学 <span aria-hidden="true">→</span></a>
        <a href="{{ '/project/' | relative_url }}">项目 <span aria-hidden="true">→</span></a>
      </div>
      {% assign author = site.author %}
      {% include contact-links.html %}
    </div>
    <picture>
      <source type="image/webp" srcset="{{ '/images/HomePage-480.webp' | relative_url }} 480w, {{ '/images/HomePage-960.webp' | relative_url }} 960w" sizes="(max-width: 720px) 96px, (max-width: 1100px) 30vw, 330px">
      <img src="{{ '/images/HomePage.png' | relative_url }}" width="1117" height="1692" fetchpriority="high" alt="James Yao holding a red Hello 2026 banner">
    </picture>
  </section>

  {% if site.news.size > 0 %}
  <section class="home-news" aria-labelledby="home-news-title">
    <h2 id="home-news-title">最近动态</h2>
    {% assign recent_news = site.news | sort: 'date' | reverse %}
    <ul>
      {% for item in recent_news limit: 2 %}
        <li><time datetime="{{ item.date | date: '%Y-%m-%d' }}">{{ item.date | date: '%Y.%m.%d' }}</time><a href="{{ item.url | relative_url }}">{{ item.title }}</a></li>
      {% endfor %}
    </ul>
    <a class="text-action" href="{{ site.baseurl }}/news/">查看全部动态 <span aria-hidden="true">→</span></a>
  </section>
  {% endif %}

  <section class="home-about" aria-labelledby="outside">
    <h2 id="outside">Beyond the classroom</h2>
    <p>I’m also a big fan of aviation. In my spare time, I often go near airports to take photos of those giant iron birds. It used to be my dream to become a pilot. I’ve always loved the feeling of flying freely, without limitations—though, of course, pilots have to follow strict rules. I was pretty naive back then!</p>
    <p>I have a wide range of hobbies, including playing badminton, tennis, and swimming. I also enjoy learning about the social sciences. I love reading philosophical works, and my favorite thinker is Friedrich Wilhelm Nietzsche. I speak Chinese and English, and I’m currently studying French and Arabic. I really hope to make friends from all over the world, and I truly believe that computer science can serve as a bridge to bring people together.</p>
    <p>I was born in 2007 and finished high school in 2025. I’d love to hear about what you’re learning. Drop me an email anytime.</p>
  </section>
</main>
