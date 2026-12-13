import React from 'react'
import '../ButtonsDiv/Buttonsdiv.css'
import Button from '../Button/Button'
import { useDispatch, useSelector } from 'react-redux'
import { showLogin } from '../../../../Redux/ForLogin/action'
import { showSignup } from '../../../../Redux/ForSignup/action'

export default function Buttonsdiv() {

    const dispatch = useDispatch()
    const {showsign} = useSelector(state => state.showSignState)

    const {show} = useSelector(state => state.showLogState)

    const showLoginSide = () => {
        dispatch(showLogin(!show))
        dispatch(showSignup(false))
    }

    const autopilotUrl = process.env.REACT_APP_AUTOPILOT_URL || "http://localhost:3000";

    return (
        <div className="btndiv">
            <a
                href={autopilotUrl}
                style={{
                    backgroundColor: "#FC8019",
                    color: "#fff",
                    padding: "10px 18px",
                    borderRadius: "4px",
                    fontWeight: 700,
                    textDecoration: "none",
                    marginRight: "12px",
                    display: "inline-flex",
                    alignItems: "center",
                    fontSize: "15px"
                }}
            >
                Autopilot
            </a>
            <div style={{cursor: "pointer"}} className="loginn" onClick={showLoginSide}>Login</div>
            <Button btncls="blackbtn" btntext="Sign up"/>
        </div>
    )
}
