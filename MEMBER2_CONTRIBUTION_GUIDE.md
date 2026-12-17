# Member 2 Contribution Guide (`mem2` Branch)

**Repository:** `https://github.com/krithikraj199-eng/ORB-X`  
**Your Target Branch:** `mem2`  
**Integration Branch:** `integrated-m1m2`

> **Important Note on Repository Structure:**  
> `mem1` already contains the integrated `Assessment Engine v2.0` runtime files inside [`backend/app/assessment_engine/v2/`](backend/app/assessment_engine/v2/) wrapped by [`adapter.py`](backend/app/assessment_engine/adapter.py). Your `mem2` upload preserves your **genuine authored V2 source files, generator, methodology, and unit test suite** using your own GitHub account without creating merge conflicts or duplicating live API modules.

---

## Step-by-Step Upload Instructions (Beginner-Friendly)

1. **Accept the GitHub Collaborator Invite:** Open GitHub notifications / email and accept the collaborator invite for `krithikraj199-eng/ORB-X`.
2. **Clone the Repository and Switch to `mem2`:**
   ```bash
   git clone https://github.com/krithikraj199-eng/ORB-X.git
   cd ORB-X
   git checkout -b mem2 origin/mem2
   ```
   *(If `mem2` already exists locally, run `git checkout mem2 && git pull origin mem2`.)*
3. **Create Your Temporary Contribution Review Folder:**  
   Create the directory **`member2_integration/v2_submission/`** at the root of the repository and copy all **13** corrected V2 deliverables into it:
   - `member2_integration/v2_submission/data_preprocessing.py`
   - `member2_integration/v2_submission/tax_engine.py`
   - `member2_integration/v2_submission/audit_engine.py`
   - `member2_integration/v2_submission/generate_dataset.py`
   - `member2_integration/v2_submission/test_engine.py`
   - `member2_integration/v2_submission/methodology.md`
   - `member2_integration/v2_submission/requirements.txt`
   - `member2_integration/v2_submission/MEMBER2_INTEGRATION_GUIDE.md`
   - `member2_integration/v2_submission/CHANGELOG.md`
   - `member2_integration/v2_submission/raw_properties.csv`
   - `member2_integration/v2_submission/generated_properties.csv`
   - `member2_integration/v2_submission/processed_properties.csv`
   - `member2_integration/v2_submission/final_audit_results.csv`

   *(Do **not** commit `.zip` archives, `.env` secrets, `.venv`, or `*.db` SQLite files.)*

4. **Run All 29 Unit Tests Locally Before Pushing:**
   ```bash
   cd member2_integration/v2_submission
   python -m unittest test_engine -v
   ```
   Verify all `29` tests report `OK`.
5. **Commit and Push to `mem2` Using Your Own GitHub Identity:**
   ```bash
   cd ../..
   git status
   git add member2_integration/v2_submission/
   git commit -m "feat(engine): contribute verified Member 2 V2 tax engine, dataset, and 29 tests"
   git push -u origin mem2
   ```
6. **Open a Pull Request for Integration Review:**
   - Open `https://github.com/krithikraj199-eng/ORB-X/pulls`
   - Click **New pull request**
   - Set **base:** `integrated-m1m2` ← **compare:** `mem2`
   - Do **not** force-push or push directly to `mem1` or `main`.

---

## What Happens During Integration (`integrated-m1m2`)
1. We compare `member2_integration/v2_submission/*.py` against [`backend/app/assessment_engine/v2/`](backend/app/assessment_engine/v2/) using SHA-256 checksums (`7fdc72be...` for `data_preprocessing.py`, `cb0d3a1c...` for `tax_engine.py`, `72b45646...` for `audit_engine.py`) so no duplicate engine logic is maintained.
2. We run the combined verification gate (`29` Member 2 tests, `30` backend pytest tests, frontend production build + lint, and Playwright E2E) before proposing a merge from `integrated-m1m2` into `main`.
