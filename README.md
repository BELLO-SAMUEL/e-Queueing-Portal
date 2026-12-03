# E-Queue Portal — Student Services Office

Skip the physical line. Students can register for a digital queue ticket, track their queue position or missed-call status in real time, and message Student Services staff directly from any phone or computer.

<table>
  <tr>
    <td align="center"><strong>Queue Flow</strong><br />Join &amp; Track IDs</td>
    <td align="center"><strong>Live Status</strong><br />Waiting, Called &amp; Missed</td>
    <td align="center"><strong>Staff Desk</strong><br />Call Next &amp; Requeue</td>
    <td align="center"><strong>Direct Chat</strong><br />Student &amp; Staff Thread</td>
  </tr>
</table>

---

## Getting Started

<p align="center">
  <img src="./screenshot/screenshot3.png" alt="E-Queue Portal Preview" width="320" />
</p>

* [Join Queue & Digital Registration](https://github.com/BELLO-SAMUEL/e-Queueing-Portal)
* [Track Position & Messages with Staff](https://github.com/BELLO-SAMUEL/e-Queueing-Portal/track.html)
* [Staff Queue Management Dashboard](https://github.com/BELLO-SAMUEL/e-Queueing-Portal/staff.html)

---
### Join Queue & Digital Registration
Students enter their full name and Matric/ID number to receive an instant tracking ID.

### Track Position & Messages with Staff
Students look up their tracking ID to view live queue status and message staff directly.
<p align="center">
  <img src="./screenshot/screenshot1.png" alt="E-Queue Portal Preview" width="320" />
</p>


### Staff Queue Management Dashboard
Staff call the next student, update ticket statuses (`Serving`, `Completed`, `Missed`, `Requeue`), and manage queue timing.
<p align="center">
  <img src="./screenshot/screenshot2.png" alt="E-Queue Portal Preview" width="320" />
</p>


## Running Locally

Install dependencies and start the development server:

```bash
pkg install python3
python --version
python3 -m http.server 8080
