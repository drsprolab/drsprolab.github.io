---
title: "Between Opening AI and Restricting It for Security: Who Sets the Conditions, and How?"
author: "Jinju Lee (Ph.D., Ourhome)"
thumbnail_author: "Jinju Lee"
summary: "The core of AI policy is not the decision to open or close in itself, but designing, alongside it, the working standards and learning environment that let the business keep moving steadily as those conditions change."
description: "Dr. Jinju Lee, a corporate training manager, discusses how to reduce shadow AI where AI features are repeatedly opened and restricted: data tiers and role sharing, safeguards and procedures, and job-specific scenario training with a field feedback loop."
topics: [Shadow AI, AI Governance, De-identification, Corporate Training]
---

<div class="daily-takeaway" markdown="1">
**Key Takeaway**

The core of AI policy is **not the "decision to open or close" in itself, but designing, alongside it, the working standards and learning environment that let the business keep moving steadily as those conditions change.** Roles for security, IT, HR, and business units should be divided and placed on top of a four-tier data classification; a safe sandbox should come with restriction and a three-step de-identification procedure with opening; and a feedback loop is needed in which job-specific scenario training and questions from the field lead to better standards. That is why training managers must sit at the same table as security, IT, and the business from the earliest stage of designing governance conditions.
</div>

<div class="daily-brief">
  <h3>The Dilemma of a Training Manager in the Age of Shadow AI</h3>
  <p class="daily-brief-cite">Jinju Lee, “Between Opening AI and Restricting It for Security: Who Sets the Conditions, and How? The Dilemma of a Training Manager in the Age of Shadow AI”</p>
  <div class="daily-brief-body">
    <p>This post presents, in the Weekly Insight format, an essay by Dr. Jinju Lee, a training manager working in industry. The body is the author's essay as written, divided into sections following its flow.</p>
    <p>The cited sources include a survey of employees, an in-depth interview study, and papers proposing governance designs; Ojowa et al. (2026) is a preprint that has not been peer reviewed. Figure 1 summarizes the content of section 02 and adds no claims that are not in the essay.</p>
  </div>
</div>

## 01 · Between Opening AI and Restricting It

Practitioners and executives alike agree on the direction: AI should be actively adopted at work to raise speed and competitiveness. But once you actually run it in a company, the need to protect confidential business information and employees' personal data means that core AI features are sometimes opened and sometimes restricted to a certain degree, depending on executive judgment and security requirements. As a training manager in the field, the biggest question I face is less the direction of the policy itself than who will take those changing conditions, by what standard, and how, and settle them into the field.

Inside a company there is core confidential business and technical information that must not leak outside. New product plans, sales pricing, and unannounced reorganization plans are typical examples. On top of this, HR and training managers like me routinely handle personal information that can identify employees: names and employee IDs, performance rating grades, promotion review comments, training completion records, and the raw open-ended responses in training satisfaction surveys that can reveal a particular team or instructor. To manage the risk of such sensitive information flowing into external AI models or being processed indiscriminately, the permitted scope of features such as file upload, document summarization, and data analysis in internal tools and external generative AI is adjusted frequently.

The concerns I feel in this process run in both directions. When features are restricted, practitioners who urgently need to summarize a report or organize a survey tend to work around the restriction with their personal smartphones or personal accounts, the phenomenon known as "shadow AI." When features are opened, on the other hand, employees find it hard to judge for themselves "whether it is okay to upload the raw training satisfaction responses or the completion status file by department," which can actually increase security risk. In fact, in an empirical study of 510 employees by Lovett and Yang (2026), the largest predictors of unauthorized AI use and concealment were not individual curiosity (3.4%) but habitual use (28.3%) and an organizational environment that supports learning (24.1%). In particular, the concealment rate was highest, at 31.2%, in organizations that had a policy but no training, while it fell to 13.8% in organizations where training accompanied the policy. Whichever decision is made, to open or to restrict, confusion in the field will not decrease unless training and working standards that fit those conditions are designed along with it.

> **Dr. Jinju Lee's Opinions · Designing the conditions, not just the open-or-close decision**<br>
> Insight: The core of AI policy is not the "decision to open or close" in itself, but designing, alongside it, the working standards and learning environment that let the business keep moving steadily as those conditions change.

Then, when the scope of AI use is opened or closed at the request of executives, how should we set those conditions? Looking at recent governance research and the cases of Korean companies, I came up with a few realistic alternatives.

## 02 · First, Who Sets the Conditions, and by What Standard?

The first is to clarify data tiers and the division of roles, that is, "who, by what standard" will set the conditions. Gegg and Büttgen (2026) propose that, when designing AI governance in the HR domain, one should first define "who controls (Who)," "what is controlled (What)," "when (When)," and "how (How)," and vary the intensity of control according to the risk of the task. Ojowa et al. (2026) likewise recommend classifying data into four tiers, Public, Internal, Confidential, and Regulated (including personal information), and setting differentiated response conditions by tier: blocking, replacement with an internal alternative, and bringing into governance. Applied in practice, couldn't we set up a cross-functional council in which the security and legal team defines the legal bottom line and items that must not leave the company, the IT and AI platform team implements upload controls and approval workflows, HR and training managers design job-specific casebooks and de-identification training, and business leaders handle exception and opening requests suited to business purposes and on-site checks? In Korea, LG Electronics operates guidelines that specify even the data items that must not be entered and character-count limits on input; Kakao runs an approval process in which its AI technology ethics team reviews submitted purposes of use, input data, and periods before granting access; and SK Telecom runs a decision-making system through a company-wide AI governance task force.

<figure class="situ-figure gov-figure" aria-labelledby="en-gov-caption">
  <div class="sf-top">Who sets the conditions, and by what standard?<br><strong>Divide the roles of security, IT, HR, and the business and place them on a four-tier data classification</strong></div>
  <div class="sf-grid">
    <div class="sf-card"><span class="sf-tag">Security · Legal</span><h4>Legal bottom line</h4><p>Define the legal bottom line and items that must not leave the company</p></div>
    <div class="sf-card"><span class="sf-tag">IT · AI platform</span><h4>Technical controls</h4><p>Implement upload controls and approval workflows</p></div>
    <div class="sf-card"><span class="sf-tag">HR · Training</span><h4>Training design</h4><p>Design job-specific casebooks and de-identification training</p></div>
    <div class="sf-card"><span class="sf-tag">Business leaders</span><h4>Field requests and checks</h4><p>Exception and opening requests suited to business purposes, and on-site checks</p></div>
  </div>
  <div class="gov-base">
    <div class="gov-base-label">Data tiers <span>Set response conditions by tier: blocking · replacement with an internal alternative · bringing into governance (Ojowa et al., 2026)</span></div>
    <div class="gov-grades"><span>Public</span><span>Internal</span><span>Confidential</span><span>Regulated &amp; personal</span></div>
  </div>
  <div class="sf-bottom">First define who (Who) controls what (What), when (When), and how (How), and vary the intensity of control by task risk (Gegg &amp; Büttgen, 2026)</div>
  <figcaption id="en-gov-caption">Figure 1. The cross-functional council structure summarizing the first alternative in section 02. The four roles are the author's proposal for practical application; the data tiers and control principles come from the two cited studies.</figcaption>
</figure>

> **Dr. Jinju Lee's Opinions · Dividing roles on top of four data tiers**<br>
> Insight: Not a one-sided standard from a single department: only when the roles of security, IT, HR, and the business are divided and placed on top of a four-tier data classification will the conditions for opening and restricting work consistently in the field.

## 03 · Second, Safeguards and Procedures Matched to the Level of Opening or Restriction

The second is to attach safeguards and procedures that practitioners can actually use, matched to the level of opening or restriction that has been set. Samsung Electronics restricted the use of external generative AI but built its own in-house "Samsung Gauss," so that PDF uploads and document summarization could be handled within the internal network; POSCO likewise separated external access but opened "P-GPT," an environment dedicated to its internal intranet, meeting security conditions and work speed at the same time. If building an in-house LLM is difficult, one could consider opening, when features are restricted, company-approved closed tools or a training sandbox using pseudonymized or dummy data so that employees do not lose their feel for using AI, and, when features are opened, training a "three-step de-identification protocol" before upload. The approach is to help people make it second nature to delete direct identifiers such as names and employee IDs, generalize indirect identifiers that could reveal a specific person, such as combinations of department, job level, and year of hire, and code key figures such as unannounced project names or contract prices.

> **Dr. Jinju Lee's Opinions · A sandbox and three-step de-identification**<br>
> Insight: Instead of the textbook instruction "Do not enter sensitive information," a safe sandbox must be attached when features are restricted, and a tangible three-step de-identification procedure when they are opened, for this to carry over into real work habits.

## 04 · Third, Job-Specific Scenario Training and a Field Feedback Loop

The third is to build job-specific scenario training and a field feedback loop instead of textbook company-wide announcements. The in-depth interview study by Saka, Hong, and Moonsamy (2026) also revealed that the longer and more abstract a company's official AI guidelines were, the less employees read them, and the more they ended up judging sensitive information by reading their colleagues or by personal instinct. In contrast, Fenwick et al. (2024) and Lovett & Yang (2026) point to social support from peers and leaders, transparent communication, and employee participation as key factors that prevent the concealment of shadow AI. So I wonder whether HR and training teams could practice removing expressions that identify individuals and departments from the raw open-ended responses in training satisfaction surveys and extracting only the patterns; sales and planning teams could practice reviewing only the structure of a proposal with client names and prices removed; and R&D and manufacturing teams could practice handling drawings and process parameters separately from public materials. Going further, if a "Safe AI Use Case Sharing Session" were held every quarter, bringing together the security team, the IT team, and the business, and a loop were built that immediately turns the ambiguities the business raises into guideline updates, couldn't the gap between policy and the field be closed much faster?

> **Dr. Jinju Lee's Opinions · Not shifting the burden of judgment onto individuals**<br>
> Insight: Abstract company-wide guidelines shift the burden of judgment onto individuals, so what is needed is scenario training based on real job-specific files and a feedback loop in which questions from the field lead directly to better standards.

## 05 · Training Managers Must Sit at the Governance Design Table

After working through all these questions, the tentative conclusion I have reached is clear. In the age of AI, corporate training managers must not remain a "notice window" that belatedly relays security policies already decided, or "feature instructors" who simply teach how to write prompts. Each time technology and policy swing between opening and restriction, the first thing to be shaken is the workflow in the field, and in those gaps shadow AI grows or, conversely, employees' attempts to use AI shrink.

Therefore, I believe training managers should not be in the role of adding training after a policy is set, but should sit at the same table as security, IT, and the business from the earliest stage of designing governance conditions. Protecting a safe sandbox so that employees' learning and experimentation do not stop even when restrictions are tightened, and, conversely, even when features are opened, building the "judgment muscle" that lets employees gauge data sensitivity and de-identify on their own rather than relying on vague fear or warnings: this is the most essential design task HRD must take on now. In the end, I believe the balance between security and innovation is created not by the number of pages in a rulebook, but by concrete condition design that employees can accept and practice in their daily work.

Of course, this is probably not a problem with a single right answer. Every time the scope of AI use changes with executives' demands and the organization's security level, I am curious what principles other corporate training and HRD managers set and how they coordinate conditions in the field. I would like to share the standards and the trial and error each of us has found while running into these problems in our own places.

---

### Insight Questions

1. When the scope of AI use is **opened or closed** at the request of executives, how should we set those conditions?
2. Could we set up a **cross-functional council** in our own organization, in which security and legal, IT and AI platform, HR and training, and business leaders divide the roles?
3. Every time the scope of AI use changes, **what principles** do other corporate training and HRD managers set, and how do they coordinate conditions in the field?

### References

{% include english-references.html %}
