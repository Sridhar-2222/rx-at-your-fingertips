# One app per role (3 Dec 2026)

Owner decision: the master app stays in the library for reference only. The bot never links to it. Every role is its
own app, with its own link, name, icon and install manifest. A role screen has no "Switch role" button.

| Role | App name | Link the bot sends (one per role) | Install manifest |
|---|---|---|---|
| driver | Bharose Driver | https://rx-fingertip.lovable.app/driver?source=app | /apps/role-driver.webmanifest |
| passenger | Bharose Passenger | https://rx-fingertip.lovable.app/passenger?source=app | /apps/role-passenger.webmanifest |
| seeker | Bharose Jobs | https://rx-fingertip.lovable.app/jobzone/seeker?source=app | /apps/role-seeker.webmanifest |
| employer | Bharose Employer | https://rx-fingertip.lovable.app/jobzone/employer?source=app | /apps/role-employer.webmanifest |
| kids | Bharose Kids | https://rx-fingertip.lovable.app/kids?source=app | /apps/role-kids.webmanifest |
| youth | Bharose Circle | https://rx-fingertip.lovable.app/circle?source=app | /apps/role-youth.webmanifest |
| devotee | Sanatana AI | https://rx-fingertip.lovable.app/temple?source=app | /apps/role-devotee.webmanifest |
| parents | Bharose Family | https://rx-fingertip.lovable.app/family?source=app | /apps/role-parents.webmanifest |
| life | Bharose Life | https://rx-fingertip.lovable.app/life?source=app | /apps/role-life.webmanifest |
| parentkids | Bharose Parents | https://rx-fingertip.lovable.app/kids?s=parent&source=app | /apps/role-parentkids.webmanifest |

How it works: opening a role screen points the browser at that role's manifest (`src/lib/role-apps.ts`), so
"Add to home screen" installs that role alone, with its own name, colour and icon (`public/icons/role-<id>-*.png`).

WAITING-COORDINATOR: (1) the bot uses the links above, one per role (next free bot version v78); (2) if the link
must also sign the person in, the hand-off path list (`GO_PATHS` / `wa_go_path_ok()`) needs the role homes added in a
database migration. The icons are simple letter placeholders until real artwork is supplied.
