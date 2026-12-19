---
layout: cv-layout
title: "CV"
permalink: /cv/
lang: en
excerpt: "James Yao’s CV covers his studies at Peking University, interest in embodied navigation, internships, projects and awards. PDFs in English and Chinese."
redirect_from:
  - /resume
---

<article class="resume" data-resume>
  <div class="resume-toolbar" role="group" aria-label="Resume tools">
    <div class="resume-actions">
      <a class="resume-action" lang="zh-Hans" data-ui-lang href="{{ '/files/cv-zh.pdf' | relative_url }}" hreflang="zh-Hans" type="application/pdf" download>中文 PDF</a>
      <a class="resume-action" href="{{ '/files/cv-en.pdf' | relative_url }}" hreflang="en" type="application/pdf" download>English PDF</a>
      <button class="resume-action" type="button" data-print-button>打印</button>
    </div>
  </div>

  <div class="resume-sheet">
    <header class="resume-header">
      <p class="resume-kicker">Curriculum Vitae</p>
      <h1>{{ site.name | escape }}</h1>
      <p class="resume-role">Computer Science undergraduate · Peking University</p>
      <p class="resume-focus"><a href="{{ '/research/#navigation' | relative_url }}">Embodied navigation</a></p>
      <address class="resume-contact" dir="ltr">
        <a href="mailto:{{ site.author.email | escape }}">{{ site.author.email | escape }}</a>
        <a href="https://github.com/{{ site.author.github }}">github.com/{{ site.author.github }}</a>
      </address>
    </header>

    <nav class="resume-jumps" aria-label="CV sections">
      <a href="#en-education">Education</a>
      <a href="#en-internships">Internships</a>
      <a href="#en-projects">Selected Projects</a>
      <a href="#en-awards">Honors &amp; Awards</a>
      <a href="#en-skills">Skills</a>
    </nav>

    <div>
      <section class="resume-section" aria-labelledby="en-education">
        <h2 id="en-education">Education</h2>
        <div class="resume-entry">
          <div class="resume-entry__head"><h3>Peking University</h3><p>Beijing, China · Sep 2025 – Present</p></div>
          <p class="resume-entry__subtitle">B.S. student, Computer Science, School of Electronics Engineering and Computer Science</p>
          <ul><li>Relevant coursework: Programming Practice, Foundations of Artificial Intelligence, Introduction to Informatics, Calculus, Advanced Algebra, and Mechanics.</li></ul>
        </div>
        <div class="resume-entry resume-entry--compact">
          <div class="resume-entry__head"><h3>Chengdu No. 7 High School</h3><p>Chengdu, China · Sep 2022 – Jun 2025</p></div>
        </div>
      </section>

      <section class="resume-section" aria-labelledby="en-internships">
        <h2 id="en-internships">Internships</h2>
        <dl class="award-list">
          {% for entry in site.data.internships %}
          <div><dt><a href="{{ '/internships/' | relative_url }}#{{ entry.id }}">{{ entry.name_en }}</a></dt><dd>{{ entry.period_en }}</dd></div>
          {% endfor %}
        </dl>
      </section>

      <section class="resume-section" aria-labelledby="en-projects">
        <h2 id="en-projects">Selected Projects</h2>
        <div class="resume-entry">
          <div class="resume-entry__head"><h3><a href="{{ '/project/#photography' | relative_url }}">AI-Assisted Mobile Photography · Innovation+ Workstation</a></h3><p>Team Lead</p></div>
          <p class="resume-entry__subtitle">Industry–university project with Xinyan Group and Peking University</p>
          <ul>
            <li>Exploring how large language models can guide everyday users to compose and capture more aesthetically effective photographs with a smartphone.</li>
            <li>Applied concepts in image segmentation and computational aesthetic assessment while coordinating the project team.</li>
          </ul>
        </div>
        <div class="resume-entry">
          <div class="resume-entry__head"><h3><a href="{{ '/project/#qianli' | relative_url }}">Qianli Interactive Fiction Reading Platform</a></h3><p>Developer</p></div>
          <ul>
            <li>Developing an interactive reading platform that uses large language models to generate story content and adapt narrative branches to reader choices.</li>
            <li>Practised prompt engineering and evaluated the practical strengths and limitations of generative AI in long-form storytelling.</li>
          </ul>
        </div>
      </section>

      <section class="resume-section" aria-labelledby="en-awards">
        <h2 id="en-awards">Honors &amp; Awards</h2>
        <dl class="award-list">
          {% for award in site.data.honors %}
          <div><dt>{% if award.prize_en %}<strong>{{ award.prize_en | escape }}</strong> · {% endif %}<span>{{ award.title_en | escape }}</span></dt><dd>{{ award.year }}</dd></div>
          {% endfor %}
        </dl>
      </section>

      <section class="resume-section" aria-labelledby="en-skills">
        <h2 id="en-skills">Skills</h2>
        <div class="resume-columns">
          <div><p><strong>Programming</strong> <bdi dir="ltr">C++, Python</bdi></p><p><strong>Tools</strong> <bdi dir="ltr">Git, GitHub</bdi></p></div>
          <div><p><strong>Languages</strong> Mandarin Chinese (native), English (fluent; TOEFL 110), French (learning)</p></div>
        </div>
      </section>
    </div>
  </div>
</article>
