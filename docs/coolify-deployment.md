# Hostinger VPS Deployment Guide using Coolify

This guide explains how to deploy this Next.js application to a Hostinger VPS using **Coolify** (a self-hosted Heroku/Netlify alternative) and **Git**. It covers setting up PostgreSQL, configuring environment variables, establishing Git integrations/webhooks, building using the project's multi-stage `Dockerfile`, and verifying the deployment.

---

## Prerequisites

1. **Hostinger VPS** running Ubuntu (22.04 or 24.04 recommended).
2. **Coolify installed** on the VPS. If not installed, run this on your VPS via SSH:
   ```bash
   curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash
   ```
3. A **GitHub/GitLab** repository containing your Next.js application source code.
4. A **Domain or Subdomain** pointed to your VPS IP address (A record configured in DNS).

---

## 1. Setting up PostgreSQL inside Coolify

Before deploying the Next.js app, we need to create the database resource.

1. **Navigate to the Coolify Dashboard**: Go to `http://<your-vps-ip>:8000` (or your Coolify subdomain).
2. **Select your Project & Environment**: Select the default project or create a new one (e.g., `boombignose-erp`), and open the environment (e.g., `production`).
3. **Add a Resource**:
   - Click on **+ New** or **Add Resource** inside the environment.
   - Choose **PostgreSQL** from the list of Databases.
4. **Configure the Database**:
   - Give it a name (e.g., `erp-postgres`).
   - Leave the default Username, Password, Database Name, and Port (`5432`) as Coolify will generate secure defaults automatically.
5. **Start the Database**:
   - Click **Start** to spin up the PostgreSQL Docker container.
6. **Obtain Connection Details**:
   - Once running, check the **Connection Strings** tab.
   - For internal communication between resources on the same Coolify network, use the **Internal Database URL** (e.g., `postgres://postgres:<password>@erp-postgres:5432/postgres`). This is more secure and faster as traffic doesn't leave the Docker network.
   - Write down this **Internal Database URL** for the environment variable configuration in Step 3.

---

## 2. Setting up Git Integration & Webhooks

To enable automatic deployments when you push code, connect your Git repository.

### Option A: Using GitHub App (Recommended)
1. In Coolify, go to **Keys & Sources** > **Git Sources**.
2. Click **Add New** and choose **GitHub App**.
3. Follow the authorization steps to grant Coolify access to your repository.

### Option B: Using Deploy Key / Personal Access Token
1. If you prefer not to use the GitHub App, add a Private Key under **Keys & Sources** > **Private Keys**.
2. Register the public key in your repository's **Deploy Keys** settings.

### Creating the Application Resource
1. Inside your project environment, click **+ New** / **Add Resource** and choose **Public/Private Repository** under Applications.
2. Select your **Git Source**, choose your repository (e.g., `username/boombignose-erp`), and specify the branch (e.g., `main`).
3. Under **Build Pack**, select **Dockerfile**. Coolify will automatically detect and build using the `Dockerfile` at the root of the project.

### Configuring Webhooks for Automated Deployments
1. In the application settings in Coolify, find the **Webhooks** section.
2. Copy the **Webhook URL** and **Secret** provided by Coolify.
3. Go to your GitHub/GitLab repository settings > **Webhooks** > **Add Webhook**.
4. Paste the Webhook URL, set Content Type to `application/json`, paste the Secret, select `Just the push event`, and save.

---

## 3. Configuring Environment Variables

Next.js needs the connection string and port configuration.

1. In the Coolify Application settings, go to the **Environment Variables** tab.
2. Add the following environment variables:
   - **`DATABASE_URL`**: Paste the **Internal Database URL** obtained in Step 1.
   - **`PORT`**: `3000` (Coolify will bind the container's exposed port `3000` to your public-facing reverse proxy).
3. **Build vs. Run-time Variables**:
   > [!IMPORTANT]
   > - Any environment variables starting with `NEXT_PUBLIC_` are baked into the client bundle at build-time. Make sure to check the **Build Variable** checkbox in Coolify for those variables.
   > - Database credentials (`DATABASE_URL`) are loaded at runtime. Make sure it is marked as a **Runtime Variable** (which is the default).

---

## 4. Building and Deploying with the Dockerfile

This project is pre-configured with a multi-stage `Dockerfile` targeting Next.js standalone output.

1. **Verify Configuration**:
   - Go to your application's **Configuration** tab in Coolify.
   - Under **Build Pack**, verify it is set to **Dockerfile**.
   - Under **Dockerfile Path**, verify it is set to `./Dockerfile`.
2. **Configure Routing**:
   - In the **Domains** field under **Configuration**, enter the domain or subdomain you want to use (e.g., `https://erp.yourdomain.com`). Coolify will automatically provision an SSL certificate via Let's Encrypt.
3. **Expose Ports**:
   - In the **Ports** settings, ensure that the exposed port is set to `3000` (matching the Dockerfile `EXPOSE 3000` instruction).
4. **Deploy**:
   - Click **Deploy** at the top right of the Coolify dashboard.
   - Coolify will pull the repository, run the multi-stage build (`deps` -> `builder` -> `runner`), start the container, and link it to the Traefik reverse proxy.

---

## 5. Verifying the Deployment

1. **Check Deployment Logs**:
   - Monitor the progress in the **Deployments** tab.
   - Look for the output `next build` success messages and container spin-up logs.
2. **Access the Application**:
   - Open your configured domain (e.g., `https://erp.yourdomain.com`) in your browser.
   - Check if the page loads successfully.
3. **Verify Database Connectivity**:
   - Perform an action that queries the database to confirm that the `pg` client successfully connects using the internal `DATABASE_URL`.
   - If you encounter a connection error, review the environment variable configuration and verify that the database container is healthy and sharing the same Coolify network pool.
