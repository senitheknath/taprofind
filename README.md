<!-- Project overview for GitHub visitors -->
<div align="center">
  <img src="mobile-app/assets/taprof-app-icon.png" alt="Taprofind logo" width="96">
  <h1>Taprofind</h1>
  <p><strong>One place to find and understand Sri Lankan public services.</strong></p>
  <p>
    <a href="https://taprofind-citizen.web.app/">Try the citizen web app</a>
    ·
    <a href="https://taprofind-web.web.app/">View the staff dashboard</a>
  </p>
  <p>English · සිංහල · தமிழ்</p>
</div>

## What Taprofind does

Finding the right public service often means searching several department websites to identify the process, required documents, and contact details. Taprofind brings those details into searchable, step-by-step guides with links back to official sources. Citizens can browse the web app as guests or use the Android app. Staff have a separate dashboard for drafting, reviewing, and publishing content.

| Citizen need | In the prototype |
| --- | --- |
| Find the right service | Search guides or browse by category. |
| Prepare for an application | Check the guide’s steps, documents, fees, and department contact details where available. |
| Verify information | Open links to the issuing department and the source cited by the guide. |
| Use a preferred language | Switch between English, Sinhala, and Tamil. Translation availability varies by guide. |
| Ask a follow-up | Use Ask AI for help finding relevant guidance, then confirm details with the official department. |

## 90-second judge walkthrough

1. Open the [citizen app](https://taprofind-citizen.web.app/) and continue as a guest.
2. Search for **identity card**. Open a National Identity Card guide and show where to find the steps, required documents, and official source.
3. Switch the interface to **සිංහල** or **தமிழ்**. Point out the language control and reopen the guide.
4. Open **Ask AI** and ask “What documents do I need for my first National Identity Card?” Compare the answer with the guide and its official source.
5. Open the [staff dashboard](https://taprofind-web.web.app/). With a staff demo account, show how a guide moves from draft and preview into review and publication.

For an Android demo, open a guide while connected, then reopen it offline to show the cached copy.

## Repository map

| Branch | What you’ll find | Documentation |
| --- | --- | --- |
| [`main`](https://github.com/senitheknath/taprofind/tree/main) | Project overview and a source snapshot of all three apps | This README |
| [`features/frontend`](https://github.com/senitheknath/taprofind/tree/features/frontend) | Citizen web app built with React, TypeScript, and Vite | [Frontend guide](frontend/README.md) |
| [`features/admin-dashboard`](https://github.com/senitheknath/taprofind/tree/features/admin-dashboard) | Staff dashboard with Firebase and local Express modes | [Dashboard guide](admin-dashboard/README.md) |
| [`features/android`](https://github.com/senitheknath/taprofind/tree/features/android) | Citizen Android app built with Expo and React Native | [Android guide](mobile-app/README.md) |

## How the prototype fits together

~~~mermaid
flowchart LR
    A["Staff dashboard<br/>draft · review · publish"] --> B["Firebase / Firestore<br/>published guides and directory"]
    B --> C["Citizen web app"]
    B --> D["Citizen Android app"]
    C --> E["Firebase AI Logic / Gemini<br/>Ask AI with guide context"]
    D --> E
~~~

Taprofind is an independent prototype. Official departments are the authority for fees, deadlines, and eligibility.
