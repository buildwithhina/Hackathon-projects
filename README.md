
# EventHub — Campus Event Management Platform

EventHub is a full-stack campus event management platform built to simplify how students discover events, register individually or in teams, and participate in college activities.

It provides organizers, volunteers, and administrators with tools to manage events, registrations, attendance, and student participation through a centralized platform.

## Features

### Student
- Browse and explore published campus events.
- View event details, schedules, venues, and registration deadlines.
- Register individually or as a team.
- Join the event waitlist when registration capacity is full or a queue is active.
- Cancel eligible registrations.
- Access individual QR passes for registered attendees.
- View registration history and achievements.
- Receive registration confirmations and event notifications.
- Access certificates through certificate links.

### Organizer
- Create and manage campus events.
- Edit event details and registration settings.
- Publish and unpublish events.
- Monitor registrations and available capacity.
- View attendee and attendance information.
- Manage event participation.

### Volunteer
- Access event check-in functionality.
- Scan attendee QR passes.
- Perform manual check-in using attendee codes.
- Verify attendance and prevent duplicate check-ins.

### Administrator
- View platform dashboard and activity.
- Monitor users, events, registrations, and attendance.
- Manage user roles.
- Publish, unpublish, and manage events.
- Review registration records.
- Monitor waitlist entries.
- Access recent platform activity.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Backend | Next.js App Router |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Authentication integration | Google OAuth |
| QR generation | qrcode, qrcode.react |
| QR scanning | jsQR |
| PDF generation | jsPDF |
| Deployment | Vercel compatible |

## Project Structure

```text
eventhub/
├── app/
│   ├── admin/
│   │   ├── events/
│   │   ├── registrations/
│   │   ├── users/
│   │   └── waitlist/
│   ├── auth/
│   ├── check-in/
│   ├── components/
│   ├── dashboard/
│   ├── forgot-password/
│   ├── login/
│   ├── my-achievements/
│   ├── my-registrations/
│   ├── notifications/
│   ├── organizer/
│   ├── register/
│   └── signup/
├── lib/
│   ├── notifications.ts
│   └── supabase/
├── supabase/
│   └── migrations/
├── public/
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (LTS recommended)
- npm
- Supabase project
- Git

### 1. Clone the repository

```bash
git clone https://github.com/buildwithhina/Hackathon-projects.git
cd Hackathon-projects
```

If EventHub is inside a subfolder, navigate to the directory containing its `package.json`.

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Create a `.env.local` file in the project root.

Add the following variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

Get these values from your Supabase project's API settings.

**Security notes:**
- Never commit `.env.local`.
- Never expose the service role key in client-side code.
- Keep service-role operations restricted to trusted server-side code.
- Never share your private API keys publicly.

### 4. Configure Supabase database

1. Open your Supabase project.
2. Navigate to SQL Editor.
3. Open the `supabase/migrations/` directory.
4. Apply all required migration files in chronological order.
5. Confirm that the database tables, functions, indexes, and policies have been created successfully.

Migrations configure the database functionality for:

- Events and event management.
- User roles and staff permissions.
- Registrations and team members.
- QR check-in and attendance.
- Certificates and activity records.
- Notifications.
- Waitlist and registration cancellation.
- Database security and access policies.

Do not run only the original event migration on a fresh database. Apply the complete migration sequence.

### 5. Configure authentication

In Supabase:

1. Open Authentication settings.
2. Configure your site URL.
3. Enable Google OAuth if Google sign-in is required.
4. Add the following callback URL to the allowed redirect URLs:

```text
http://localhost:3000/auth/callback
```

For production, add your deployed domain's callback URL as well.

### 6. Start the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## User Roles

EventHub supports four main roles:

| Role | Access |
|---|---|
| Student | Explore events, register, manage passes and notifications |
| Organizer | Create and manage events, monitor participation |
| Volunteer | Scan QR passes and manage check-in |
| Admin | Manage users, events, registrations, and platform activity |

Staff roles should be assigned through the authorized administrator workflow or the documented database setup procedure.

Do not make a user an administrator by changing client-side values.

## Registration and Waitlist Flow

1. A student selects a published event.
2. The registration system checks event availability and eligibility.
3. Students can register individually or as a team.
4. When capacity is unavailable or a waitlist queue is active, eligible students can join the waitlist.
5. When seats become available, the waitlist promotion process attempts to promote eligible teams in queue order.
6. Registration and cancellation updates are reflected in the platform.

Team registrations are subject to event capacity and validation rules.

## QR Check-in Flow

1. A successful registration generates individual attendee passes.
2. Each attendee can access their QR pass through My Registrations.
3. Authorized volunteers and organizers open the Check-in page.
4. The attendee's pass is scanned or manually verified.
5. Successful check-ins are recorded.
6. Repeat scans are handled by the check-in validation system.

Camera access requires browser permission and HTTPS or localhost.

## Notifications

EventHub provides an in-app notification system for registration confirmations and important event updates.

Students can:
- View notifications.
- Mark individual notifications as read.
- Mark all notifications as read.

## Production Build

Run the following commands before deployment:

```bash
npm run lint
npm run build
```

Start the production server locally:

```bash
npm run start
```

## Deployment

EventHub can be deployed on platforms supporting Next.js, such as Vercel.

General deployment steps:

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Configure the required environment variables.
4. Verify Supabase authentication callback URLs.
5. Ensure all database migrations have been applied.
6. Deploy the application.
7. Verify authentication, role permissions, registration, and check-in flows.

Never upload `.env.local`, service-role keys, or other secrets to GitHub.

## Security

The application uses server-side authentication and database access controls.

Important security measures include:

- Role-based access control.
- Supabase Row Level Security policies.
- Server-side validation for sensitive actions.
- Restricted administrative operations.
- Secure QR check-in validation.
- Database-backed registration and capacity checks.

Security should be verified against the complete database migration sequence before production use.

## Future Improvements

- Advanced event analytics.
- Email and push notification integration.
- Improved reporting and exports.
- Enhanced event discovery and filtering.
- Additional participation insights.

## License

This project is currently private and intended for educational, academic, and demonstration purposes.
